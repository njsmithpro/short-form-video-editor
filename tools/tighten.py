#!/usr/bin/env python3
"""Cut the dead air out of a talking clip. Picture and sound are cut together, so the lips stay in sync.
Also trims the odd face before the first word and after the last one.

usage: tighten.py in.mp4 out.mp4 [--gap 0.28] [--before 0.08] [--after 0.12] [--tight] [--drop 12.4-15.0 ...]
  --gap     pauses longer than this many seconds get cut
  --before / --after   breathing room kept around the words
  --tight   TikTok pace: the same as --gap 0.14 --before 0.04 --after 0.06
  --drop    also remove this stretch (a flubbed or repeated line). Can be used more than once
"""
import argparse, array, json, math, os, subprocess, sys, tempfile, wave
HERE = os.path.dirname(os.path.realpath(__file__))

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: sys.exit("tighten: " + (r.stderr or r.stdout)[-1200:])
    return r.stdout

def loud_parts(wav, gap, strict=False):
    """Stretches of sound, split wherever it stays quiet for longer than `gap`. The level is set from this clip."""
    with wave.open(wav) as f: rate, pcm = f.getframerate(), array.array("h", f.readframes(f.getnframes()))
    hop = rate // 100
    db = []
    for i in range(0, len(pcm) - hop + 1, hop):
        block = pcm[i:i + hop]
        db.append(20 * math.log10(max(1.0, math.sqrt(sum(x * x for x in block) / hop)) / 32768))
    if not db: return []
    order = sorted(db); voice, room = order[int(len(order) * 0.9)], order[int(len(order) * 0.05)]
    level = voice - 22 if strict else min(voice - 18, max(voice - 32, room + 8))
    parts = []
    for i, v in enumerate(db):
        if v < level: continue
        t = i / 100
        if parts and t - parts[-1][1] <= gap: parts[-1][1] = t + 0.01
        else: parts.append([t, t + 0.01])
    return [p for p in parts if p[1] - p[0] >= 0.04]   # ignore clicks

def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("src"); p.add_argument("out")
    p.add_argument("--gap", type=float, default=0.28)
    p.add_argument("--before", type=float, default=0.08)
    p.add_argument("--after", type=float, default=0.12)
    p.add_argument("--drop", action="append", default=[])
    p.add_argument("--tight", action="store_true")
    a = p.parse_args()
    if a.tight: a.gap, a.before, a.after = 0.14, 0.04, 0.06
    if not os.path.isfile(a.src): sys.exit(f"tighten: not found: {a.src}")
    if os.path.realpath(a.src) == os.path.realpath(a.out): sys.exit("tighten: the output must be a new file.")
    try: drops = [tuple(float(x) for x in d.split("-")) for d in a.drop]
    except ValueError: sys.exit("tighten: write --drop as start-end, for example 12.4-15.0")
    if any(len(d) != 2 or d[0] >= d[1] for d in drops): sys.exit("tighten: write --drop as start-end, for example 12.4-15.0")
    info = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,r_frame_rate:format=duration", "-of", "json", a.src]))
    if not any(s["codec_type"] == "audio" for s in info["streams"]): sys.exit("tighten: this clip has no sound.")
    dur = float(info["format"]["duration"])
    n, d = next(s["r_frame_rate"] for s in info["streams"] if s["codec_type"] == "video").split("/")
    fps = min(60.0, float(n) / float(d))

    with tempfile.TemporaryDirectory() as tmp:
        wav, words_p = os.path.join(tmp, "a.wav"), os.path.join(tmp, "w.json")
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", a.src, "-vn", "-ac", "1", "-ar", "16000", wav])
        run([sys.executable, os.path.join(HERE, "transcribe.py"), wav, words_p])
        words = json.load(open(words_p))["words"]
        if not words: sys.exit("tighten: no speech found.")
        # The speech model says where talking starts and stops. The sound level says where the pauses are.
        first, last = words[0]["start"] - 0.15, words[-1]["end"] + 0.15
        segs = []
        for s, e in loud_parts(wav, a.gap):
            s, e = max(s, first), min(e, last)
            pieces = [(s, e)] if e > s else []
            for ds, de in drops:
                pieces = [q for x, y in pieces for q in ((x, min(y, ds)), (max(x, de), y)) if q[1] > q[0]]
            segs += [list(q) for q in pieces]
        if not segs: sys.exit("tighten: nothing left to keep.")
        # Softer gaps (breaths, room noise) that were kept on purpose. Listed so they can be dropped by hand.
        talk = loud_parts(wav, 0.1, strict=True)
        soft = [(x[1], y[0]) for x, y in zip(talk, talk[1:]) if y[0] - x[1] >= 0.2]
        # Pad, without running into the neighbour, and land on whole frames.
        cut = []
        for i, (s, e) in enumerate(segs):
            lo = cut[-1][1] if cut else 0.0
            hi = segs[i + 1][0] if i + 1 < len(segs) else dur
            s, e = max(lo, s - a.before), min(hi, dur, e + a.after)
            for ds, de in drops:
                if ds < e <= de or (s < ds < e): e = min(e, ds) if ds > s else e
                if ds <= s < de: s = de
            s, e = round(s * fps) / fps, round(e * fps) / fps
            if e > s: cut.append((s, e))
        g = [f"[0:v]fps={fps:.5f},split={len(cut)}" + "".join(f"[iv{i}]" for i in range(len(cut))),
             f"[0:a]aresample=48000,asplit={len(cut)}" + "".join(f"[ia{i}]" for i in range(len(cut)))]
        for i, (s, e) in enumerate(cut):
            L = e - s
            g.append(f"[iv{i}]trim=start={s:.5f}:end={e:.5f},setpts=PTS-STARTPTS[v{i}]")
            g.append(f"[ia{i}]atrim=start={s:.5f}:end={e:.5f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={max(0, L - 0.008):.5f}:d=0.008[a{i}]")
        g.append("".join(f"[v{i}][a{i}]" for i in range(len(cut))) + f"concat=n={len(cut)}:v=1:a=1[v][a]")
        run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", a.src, "-filter_complex", ";".join(g), "-map", "[v]", "-map", "[a]",
             "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", a.out])
    new = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", a.out]))
    exact, t = [], 0.0
    for s, e in cut[:-1]: t += e - s; exact.append(round(t, 5))
    joins = [round(x, 2) for x in exact]
    json.dump({"size": os.path.getsize(a.out), "joins": exact}, open(a.out + ".joins.json", "w"))   # ve.mjs lands its cuts on these
    left = []
    for s, e in soft:
        for cs, ce in cut:
            x, y = (cs if s <= cs else s + 0.05), (ce if e >= ce else e - 0.05)   # keep a little air next to the words
            if y - x >= 0.12: left.append(f"{x:.2f}-{y:.2f}")
    print(json.dumps({"before": round(dur, 2), "after": round(new, 2), "kept": [[round(s, 2), round(e, 2)] for s, e in cut],
                      "joins_in_new_file": joins, "soft_pauses_left_to_drop": left, "file": a.out}))

if __name__ == "__main__": main()

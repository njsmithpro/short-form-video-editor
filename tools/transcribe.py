"""Word-level timing for a voiceover, on device (Parakeet via MLX).
usage: transcribe.py AUDIO OUT.json [--script script.txt]
With --script, the script's own spelling and punctuation are kept and only the
timings come from the recognition (matched in order; gaps are interpolated)."""
import os, sys, json, re, difflib
os.environ.setdefault("HF_HUB_VERBOSITY", "error")   # hides a sign-in notice that does not matter here

def norm(w): return re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))

def recognise(path):
    try:
        from parakeet_mlx import from_pretrained
    except ImportError as e:
        if "Metal" in str(e):
            sys.exit("transcribe: this command cannot reach the Mac's graphics chip, because the app is running it in a sandbox.\n"
                     "Run the same command again OUTSIDE the sandbox (ask the user to approve it). Do not time the words by hand.")
        raise
    model = from_pretrained("mlx-community/parakeet-tdt-0.6b-v3")
    res = model.transcribe(path)
    words = []
    for sent in res.sentences:
        for tok in sent.tokens:
            t = tok.text
            if t.startswith(" ") or not words:
                words.append({"text": t.strip(), "start": float(tok.start), "end": float(tok.end)})
            else:
                words[-1]["text"] += t
                words[-1]["end"] = float(tok.end)
    return [w for w in words if w["text"]]

def align(script, heard):
    sw = script.split()
    a = [norm(w) for w in sw]; b = [norm(w["text"]) for w in heard]
    out = [None] * len(sw)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                out[i1 + k] = (heard[j1 + k]["start"], heard[j1 + k]["end"])
        elif tag == "replace" and (i2 - i1) > 0 and (j2 - j1) > 0:
            # spread the heard span across the script words by length
            s, e = heard[j1]["start"], heard[j2 - 1]["end"]
            lens = [max(1, len(a[i])) for i in range(i1, i2)]; tot = sum(lens); t = s
            for n, i in enumerate(range(i1, i2)):
                d = (e - s) * lens[n] / tot; out[i] = (t, t + d); t += d
    # interpolate anything unmatched between neighbours
    end = heard[-1]["end"] if heard else 0.0
    i = 0
    while i < len(out):
        if out[i] is None:
            j = i
            while j < len(out) and out[j] is None: j += 1
            s = out[i - 1][1] if i > 0 else 0.0
            e = out[j][0] if j < len(out) else end
            step = (e - s) / max(1, j - i)
            for k in range(i, j): out[k] = (s + step * (k - i), s + step * (k - i + 1))
            i = j
        else: i += 1
    return [{"text": sw[i], "start": round(out[i][0], 3), "end": round(out[i][1], 3)} for i in range(len(sw))]

if __name__ == "__main__":
    audio, outp = sys.argv[1], sys.argv[2]
    script = None
    if "--script" in sys.argv: script = open(sys.argv[sys.argv.index("--script") + 1]).read().strip()
    heard = recognise(audio)
    words = align(script, heard) if script else [{"text": w["text"], "start": round(w["start"], 3), "end": round(w["end"], 3)} for w in heard]
    ratio = None
    if script:
        ratio = round(difflib.SequenceMatcher(None, [norm(w) for w in script.split()], [norm(w["text"]) for w in heard], autojunk=False).ratio(), 3)
    json.dump({"words": words, "heard": " ".join(w["text"] for w in heard), "script_match": ratio}, open(outp, "w"), indent=1)
    print(json.dumps({"words": len(words), "script_match": ratio, "end": words[-1]["end"] if words else 0}))

#!/usr/bin/env python3
"""Stitch a UGC ad: one talking clip, B-roll laid over its words, native captions.
usage: python3 stitch.py plan.json out.mp4     needs: ffmpeg, Pillow, faster-whisper

plan.json
 base    the talking clip. Its voice runs the whole way through
 script  the exact words, so captions are spelt right
 shots   [{"clip": "talking.mp4", "say": "first words of the line"},
          {"clip": "broll-mugs.mp4", "say": "I've had three", "in": 0.6, "crop": 1.0, "focus": [0.5, 0.4]}]
         "in" = where to start in a B-roll clip. "crop" = 1 is the full frame, 1.28 is closer. "focus" = what to keep in the middle
 cut     optional, a pause to remove from the talking clip: [[4.1, 4.6]]. Only allowed where a B-roll shot hides it
 whole   optional, true to keep the quiet bit before the first word and after the last one
 captions  optional, false for none
 font    optional, path to a .ttf

The talking is one unbroken shot: this script never cuts or zooms it where people can see.
Guides: 1080x1920. Safe box x 120-888, y 288-1248. Captions sit in one place, centred at y 1190."""
import sys, json, re, subprocess as sp, difflib, os
from PIL import Image, ImageDraw, ImageFont
W, H = 1080, 1920; SAFE = (120, 288, 888, 1248); CY = 1190; SIZE = 60; WORDS, CHARS = 4, 24
def run(*a): 
    r = sp.run([str(x) for x in a], capture_output=True, text=True)
    if r.returncode: sys.exit('FAILED: ' + ' '.join(map(str, a))[:200] + '\n' + r.stderr[-1500:])
    return r.stdout + r.stderr
def probe(f):
    s = json.loads(sp.check_output(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', f]))
    v = [x for x in s['streams'] if x['codec_type'] == 'video'][0]; a, b = v['r_frame_rate'].split('/')
    return dict(w=v['width'], h=v['height'], fps=int(a) / int(b), dur=float(s['format']['duration']))
def jumps(f, dur):
    """Times where the picture skips inside a clip that should be one shot. A guide: watch the clip too."""
    o = run('ffmpeg', '-hide_banner', '-i', f, '-an', '-vf', "scale=180:-2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", '-f', 'null', '-')
    T = [float(x) for x in re.findall(r'pts_time:([\d.]+)', o)]; Y = [float(x) for x in re.findall(r'YAVG=([\d.]+)', o)]; hit = []
    for i, (t, y) in enumerate(zip(T, Y)):
        near = sorted(Y[max(0, i - 8):i] + Y[i + 1:i + 9])
        if near and y > 6 and y > 3 * near[-2] and .1 < t < dur - .1: hit.append(t)
    return hit
norm = lambda s: re.sub(r"[^a-z0-9]", '', s.lower().replace('’', "'"))

def timings(base, script):
    """Script words, each with the time it is really said."""
    import numpy as np
    from faster_whisper import WhisperModel
    # ffmpeg reads the sound, because faster-whisper's own reader breaks with the newest PyAV
    pcm = sp.check_output(['ffmpeg', '-v', 'error', '-i', base, '-vn', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'])
    seg, _ = WhisperModel('small.en', device='cpu', compute_type='int8').transcribe(np.frombuffer(pcm, np.float32), word_timestamps=True, initial_prompt=script)
    heard = [(w.start, w.end, w.word.strip()) for s in seg for w in s.words]; S = script.split(); T = [None] * len(S)
    m = difflib.SequenceMatcher(None, [norm(x) for x in S], [norm(h[2]) for h in heard], autojunk=False)
    for a, b, n in m.get_matching_blocks():
        for i in range(n): T[a + i] = heard[b + i][:2]
    miss = [S[i] for i, t in enumerate(T) if t is None]; i = 0
    while i < len(T):
        if T[i] is None:
            j = i
            while j < len(T) and T[j] is None: j += 1
            a = T[i - 1][1] if i else max(0, (T[j][0] if j < len(T) else 1) - .3 * (j - i)); b = T[j][0] if j < len(T) else a + .3 * (j - i)
            for k in range(i, j): T[k] = (a + (b - a) * (k - i) / (j - i), a + (b - a) * (k - i + 1) / (j - i))
            i = j
        i += 1
    print('heard:', ' '.join(h[2] for h in heard)); print('script words not heard as written:', miss or 'none')
    return [(a, b, w) for (a, b), w in zip(T, S)]

def main(plan, out):
    P = json.load(open(plan)); base = P['base']; B = probe(base); fps = B['fps']; fr = lambda t: round(t * fps) / fps
    words = timings(base, P['script'])
    first, last = fr(max(0, words[0][0] - .08)), fr(min(B['dur'], words[-1][1] + .3))
    if P.get('whole'): first, last = 0.0, fr(B['dur'])
    for (a, b, w), (c, d, x) in zip(words, words[1:]):
        if c - b > .45: print(f'pause {c-b:.2f}s after "{w}" at {b:.2f}s of the talking clip')
    for s in P['shots']:  # the same file under another name is still the talking clip
        if os.path.exists(s['clip']) and os.path.samefile(s['clip'], base): s['clip'] = base
    for a, b in P.get('cut', []):
        gone = [w for c, d, w in words if min(b, d) - max(a, c) > .5 * max(d - c, .05)]
        if gone: sys.exit(f'STOP: the cut {a}-{b}s takes out words: {" ".join(gone)}')
    keep, t = [], first
    for a, b in sorted(P.get('cut', [])): keep.append((t, fr(a))); t = max(t, fr(b))
    keep.append((t, last)); keep = [(a, b) for a, b in keep if b > a]
    def film(t):
        x = 0
        for a, b in keep:
            if t <= b: return x + max(0, t - a)
            x += b - a
        return x
    total = sum(b - a for a, b in keep); W2 = [(film(a), film(b), w) for a, b, w in words]
    N = [norm(w[2]) for w in words]; starts, pos = [], 0
    for s in P['shots']:
        q = [norm(x) for x in s['say'].split()]
        hit = next((i for i in range(pos, len(N) - len(q) + 1) if N[i:i + len(q)] == q), None)
        if hit is None: sys.exit(f'"{s["say"]}" is not in the script after the last shot')
        starts.append(hit); pos = hit + 1
    at = [0.0] + [fr(max(0, W2[i][0] - .04)) for i in starts[1:]] + [total]
    # the talking has to look like one shot
    talk = [s for s in P['shots'] if s['clip'] == base]
    if len({(s.get('crop', 1), tuple(s.get('focus', [.5, .4]))) for s in talk}) > 1: sys.exit('STOP: the talking clip has more than one crop or focus. It would look like a zoom. Give every talking shot the same ones.')
    seen = lambda x: any(s['clip'] == base and a - 1e-3 <= x <= b + 1e-3 for s, a, b in zip(P['shots'], at, at[1:]))
    x = 0
    for (a, b), (c, d) in zip(keep, keep[1:]):
        x += b - a
        if seen(x): sys.exit(f'STOP: the cut at {b:.2f}-{c:.2f}s would show as a jump while they are talking. Put a B-roll shot over it, leave the pause in, or film the take again.')
    for t in jumps(base, B['dur']):
        if first < t < last and any(a <= t <= b for a, b in keep) and seen(film(t)): print(f'JUMP at {t:.2f}s of {base}: the picture skips while they are on screen. Look at it. If you can see it, film the take again.')
    # picture: one flat list of (clip, in, length, crop, focus)
    parts = []
    for s, a, b in zip(P['shots'], at, at[1:]):
        z, f = s.get('crop', 1), s.get('focus', [.5, .4])
        if s['clip'] == base:
            x = 0
            for u, v in keep:
                p, q = max(a, x), min(b, x + v - u)
                if q - p > .5 / fps: parts.append((base, u + p - x, q - p, z, f))
                x += v - u
        else:
            i = s.get('in', 0); D = probe(s['clip'])['dur']
            if i + b - a > D + .02: sys.exit(f'{s["clip"]} is too short: needs {b-a:.2f}s from {i}s, has {D:.2f}s')
            parts.append((s['clip'], i, b - a, z, f))
        print(f'{a:6.2f} - {b:6.2f}  {s["clip"]}  "{s["say"]}..."')
    # captions: up to 4 words, never over a cut or a full stop
    font = P.get('font') or next((f for f in ('TikTokSans.ttf', '/usr/share/fonts/truetype/montserrat/Montserrat-Bold.ttf') if os.path.exists(f)), None)
    if not font: font = sp.check_output(['fc-match', '-f', '%{file}', 'Montserrat:bold'], text=True)
    F = ImageFont.truetype(font, SIZE)
    try: F.set_variation_by_axes([700 if x['name'] in (b'Weight', 'Weight') else x['default'] for x in F.get_variation_axes()])
    except Exception: pass
    st = round(SIZE * .14 / 2 + 1); caps, cur = [], []
    if P.get('captions', True):
        for i, w in enumerate(W2):
            cur.append(i); txt = ' '.join(W2[k][2] for k in cur); nxt = ' '.join([txt, W2[i + 1][2]]) if i + 1 < len(W2) else ''
            if not nxt or i + 1 in starts or re.search(r'[.!?]$' if len(cur) == 1 else r'[.!?,]$', w[2]) or len(cur) == WORDS or len(nxt) > CHARS or F.getlength(nxt) + 2 * st > SAFE[2] - SAFE[0]:
                caps.append([W2[cur[0]][0] - .04, W2[i][1], re.sub(r'[.,;:]+$', '', txt)]); cur = []
        for i, c in enumerate(caps):
            n = caps[i + 1][0] if i + 1 < len(caps) else total; cuts = [x for x in at if x > c[0] + .06]
            c[0] = max([0, c[0]] + [x for x in at if abs(x - c[0]) < .06]); c[1] = min(n if n - c[1] < .6 else c[1] + .25, n, cuts[0] if cuts else total)
        os.makedirs('caps', exist_ok=True)
        for i, c in enumerate(caps):
            im = Image.new('RGBA', (W, 120)); d = ImageDraw.Draw(im)
            d.text((W / 2, 60), c[2], font=F, fill='white', stroke_width=st, stroke_fill='black', anchor='mm'); im.save(f'caps/{i}.png')
            print(f'  caption {c[0]:5.2f} - {c[1]:5.2f}  {c[2]}')
    # render
    inp, g = [], []
    for i, (c, a, n, z, f) in enumerate(parts):
        inp += ['-ss', f'{a:.4f}', '-t', f'{n + .5:.4f}', '-i', c]; nf = round(n * fps)
        g.append(f"[{i}:v]fps={fps},trim=end_frame={nf},setpts=PTS-STARTPTS,crop=w='min(iw,ih*{W}/{H})/{z}':h='min(ih,iw*{H}/{W})/{z}':x='clip(iw*{f[0]}-ow/2,0,iw-ow)':y='clip(ih*{f[1]}-oh/2,0,ih-oh)',scale={W}:{H}:flags=lanczos,setsar=1,format=yuv420p[v{i}]")
    k = len(parts); g.append(''.join(f'[v{i}]' for i in range(k)) + f'concat=n={k}:v=1:a=0[c0]')
    for i, c in enumerate(caps):
        inp += ['-i', f'caps/{i}.png']; g.append(f"[c{i}][{k+i}:v]overlay=0:{CY-60}:enable='gte(t,{c[0]:.3f})*lt(t,{c[1]:.3f})'[c{i+1}]")
    j = k + len(caps); inp += ['-i', base]; m = len(keep)
    for i, (a, b) in enumerate(keep): g.append(f'[{j}:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={b-a-.01:.4f}:d=0.01[a{i}]')
    g.append(''.join(f'[a{i}]' for i in range(m)) + f'concat=n={m}:v=0:a=1,aresample=48000[aa]')
    run('ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(g), '-map', f'[c{len(caps)}]', '-map', '[aa]', '-c:v', 'libx264', '-crf', 18, '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', 'mix.mkv')
    # loudness: lift the voice to -14 LUFS and hold the peaks. aformat first, or older ffmpeg stops on the channel layout
    lufs = lambda f, af: float(re.findall(r'I:\s+(-?[\d.]+) LUFS', run('ffmpeg', '-hide_banner', '-i', f, '-vn', '-af', af + 'ebur128', '-f', 'null', '-'))[-1])
    pre = 'aformat=channel_layouts=stereo,'; lv = lambda x: f'{pre}volume={x:.2f}dB,alimiter=limit=0.8:level=false:attack=2:release=60,'
    gain = -14 - lufs('mix.mkv', pre)
    for _ in range(3): gain += -14 - lufs('mix.mkv', lv(gain))
    run('ffmpeg', '-y', '-v', 'error', '-i', 'mix.mkv', '-c:v', 'copy', '-af', lv(gain) + 'aresample=48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out)
    print(f'voice lifted {gain:.1f} dB, now {lufs(out, ""):.1f} LUFS')
    # check sheet: the middle of every caption, then both sides of every cut, with the guides drawn on
    ts = [(c[0] + c[1]) / 2 for c in caps] + [x + d for x in at[1:-1] for d in (-1.5 / fps, .5 / fps)]; fs = []
    for i, t in enumerate(ts):
        run('ffmpeg', '-y', '-v', 'error', '-ss', f'{t:.3f}', '-i', out, '-frames:v', 1, f'caps/f{i}.png'); im = Image.open(f'caps/f{i}.png').convert('RGB'); d = ImageDraw.Draw(im)
        d.rectangle(SAFE, outline=(255, 225, 0), width=5); d.text((30, 30), f'{t:.2f}s', font=F, fill='yellow', stroke_width=4, stroke_fill='black'); fs.append(im.resize((216, 384)))
    if not fs: return print(f'DONE {out}')
    c = 8; sh = Image.new('RGB', (216 * c, 384 * -(-len(fs) // c)))
    for i, im in enumerate(fs): sh.paste(im, (216 * (i % c), 384 * (i // c)))
    sh.save('check.jpg', quality=80); p = probe(out); print(f'DONE {out} {p["dur"]:.2f}s {p["w"]}x{p["h"]} {fps:g}fps. Look at check.jpg: yellow box = safe area')
main(*sys.argv[1:3])

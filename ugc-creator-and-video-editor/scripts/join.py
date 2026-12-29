#!/usr/bin/env python3
"""Join takes into one file, each at the same loudness.
usage: python3 join.py joined.mp4 opening.mp4:0-5.4 middle.mp4 ending.mp4:0.2-13.5     needs: ffmpeg
After the file name, :from-to is the part to keep, in seconds. Leave it off to keep the whole clip."""
import sys, re, json, subprocess as sp
def run(*a):
    r = sp.run([str(x) for x in a], capture_output=True, text=True)
    if r.returncode: sys.exit('FAILED\n' + r.stderr[-1500:])
    return r.stdout + r.stderr
def probe(f):
    s = json.loads(sp.check_output(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', f]))
    if not any(x['codec_type'] == 'audio' for x in s['streams']): sys.exit(f'{f} has no sound')
    v = [x for x in s['streams'] if x['codec_type'] == 'video'][0]
    return v['width'], v['height'], v['r_frame_rate'], float(s['format']['duration'])
if len(sys.argv) < 3: sys.exit(__doc__)
out, parts = sys.argv[1], []
for a in sys.argv[2:]:
    m = re.fullmatch(r'(.+?):([\d.]+)-([\d.]+)', a); f = m[1] if m else a; d = probe(f)[3]
    t0, t1 = (float(m[2]), float(m[3])) if m else (0, d)
    if t1 > d + .05 or t1 <= t0: sys.exit(f'{f} is {d:.2f}s long, so {t0}-{t1} does not work')
    parts.append((f, t0, min(t1, d)))
W, H, R, _ = probe(parts[0][0]); inp, g, at = [], [], 0
for i, (f, a, b) in enumerate(parts):
    lv = float(re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', run('ffmpeg', '-hide_banner', '-ss', a, '-t', b - a, '-i', f, '-vn', '-af', 'ebur128', '-f', 'null', '-'))[-1])
    gain = max(-12, min(12, -18 - lv)) if lv > -60 else 0
    inp += ['-ss', a, '-t', b - a, '-i', f]
    g.append(f'[{i}:v]fps={R},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},setsar=1,format=yuv420p,setpts=PTS-STARTPTS[v{i}]')
    g.append(f'[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={gain:.2f}dB,afade=t=in:d=0.01,afade=t=out:st={b-a-.01:.3f}:d=0.01,asetpts=PTS-STARTPTS[a{i}]')
    print(f'{at:6.2f} - {at+b-a:6.2f}  {f} {a:g}-{b:g}  level {gain:+.1f} dB'); at += b - a
n = len(parts); g.append(''.join(f'[v{i}][a{i}]' for i in range(n)) + f'concat=n={n}:v=1:a=1[v][a]')
run('ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', ';'.join(g), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', 16, '-preset', 'fast', '-c:a', 'aac', '-b:a', '256k', out)
print(f'DONE {out} {probe(out)[3]:.2f}s')

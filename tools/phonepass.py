#!/usr/bin/env python3
"""Make generated footage look more like a real phone upload: smaller, re-compressed, then scaled back up,
with a very slow brightness drift like a phone's auto-exposure. Run it before captions so text stays sharp.
Use it on generated clips only, never on real footage or a product close-up where the label must stay crisp.

usage: phonepass.py in.mp4 out.mp4 [soft|hard]
"""
import os, subprocess, sys, tempfile
PRESETS = {"soft": (600, 25), "hard": (400, 30)}

def main():
    preset = sys.argv[3] if len(sys.argv) > 3 else "soft"
    if len(sys.argv) < 3 or preset not in PRESETS: sys.exit(__doc__)
    src, dst = sys.argv[1], sys.argv[2]
    if os.path.realpath(src) == os.path.realpath(dst): sys.exit("phonepass: the output must be a new file.")
    w, crf = PRESETS[preset]
    W, H = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", src],
                          capture_output=True, text=True, check=True).stdout.strip().split(",")[:2]
    with tempfile.TemporaryDirectory() as tmp:
        low = os.path.join(tmp, "low.mp4")
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-i", src, "-vf", f"scale={w}:-2:flags=area", "-c:v", "libx264", "-crf", str(crf),
                        "-x264-params", "deblock=-1,-1", "-an", low], check=True)
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-i", low, "-i", src, "-map", "0:v", "-map", "1:a?",
                        "-vf", f"scale={W}:{H}:flags=bilinear,eq=brightness='0.011*sin(2*PI*t/7.5)':eval=frame",
                        "-c:v", "libx264", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", dst], check=True)
    print(f"phone pass ({preset}): {dst}")

if __name__ == "__main__": main()

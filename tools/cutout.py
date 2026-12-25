#!/usr/bin/env python3
"""cutout: person cutout matte for a video, on any machine.

usage: python3 cutout.py in.mp4 out_mask.mov [--engine auto|apple|rvm] [--seconds N]

Writes a greyscale matte video (white = person) at the source size and frame rate.
Make it ONCE per clip, then composite with ffmpeg alphamerge. Never rebuild or
re-clean the matte inside every render.

Engines (auto picks the first that works):
  apple  macOS only. Apple Vision person segmentation (bin/personmatte, compiled from personmatte.swift on first run).
         Runs on the Neural Engine, barely touches CPU or RAM.
  rvm    Any OS (Linux cloud box, Windows, Mac). Robust Video Matting, open source,
         CPU via onnxruntime. Needs: pip install -r cutout-requirements.txt; the model
         downloads to models/ next to this script on first use (gitignored). Slower, but temporally stable.
Runs at low priority so the machine stays usable.
"""
import os, sys, platform, subprocess, shutil, argparse, json, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PERSONMATTE = os.path.join(HERE, "bin", "personmatte")
MODEL = os.path.join(HERE, "models", "rvm_mobilenetv3_fp32.onnx")
MODEL_URL = "https://github.com/PeterL1n/RobustVideoMatting/releases/download/v1.0.0/rvm_mobilenetv3_fp32.onnx"

try: os.nice(10)
except Exception: pass


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height,r_frame_rate:stream_side_data=rotation", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    s = json.loads(out)["streams"][0]
    w, h = s["width"], s["height"]
    rot = 0
    for sd in s.get("side_data_list", []) or []:
        rot = int(sd.get("rotation", 0) or 0)
    if abs(rot) in (90, 270): w, h = h, w
    return w, h, s["r_frame_rate"]


def apple(inp, out, seconds):
    if platform.system() != "Darwin": raise RuntimeError("apple engine needs macOS")
    if not os.path.exists(PERSONMATTE):
        src = os.path.join(HERE, "personmatte.swift")
        os.makedirs(os.path.dirname(PERSONMATTE), exist_ok=True)
        subprocess.run(["swiftc", "-O", src, "-o", PERSONMATTE], check=True)
    args = [PERSONMATTE, inp, out, "accurate"] + ([str(seconds)] if seconds else [])
    subprocess.run(args, check=True)


def rvm(inp, out, seconds):
    import numpy as np
    import onnxruntime as ort
    if not os.path.exists(MODEL):
        os.makedirs(os.path.dirname(MODEL), exist_ok=True)
        print("downloading RVM model ...", file=sys.stderr)
        urllib.request.urlretrieve(MODEL_URL, MODEL)
    w, h, fps = probe(inp)
    threads = max(1, min(8, (os.cpu_count() or 4) // 2))
    so = ort.SessionOptions(); so.intra_op_num_threads = threads
    sess = ort.InferenceSession(MODEL, so, providers=["CPUExecutionProvider"])
    ratio = np.array([min(1.0, 512 / max(w, h))], dtype=np.float32)
    rec = [np.zeros([1, 1, 1, 1], dtype=np.float32)] * 4
    t = ["-t", str(seconds)] if seconds else []
    rd = subprocess.Popen(["ffmpeg", "-v", "error"] + t + ["-i", inp, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                          stdout=subprocess.PIPE)
    wr = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{w}x{h}",
                           "-r", fps, "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12",
                           "-pix_fmt", "yuv420p", "-threads", "2", out], stdin=subprocess.PIPE)
    n, fs = 0, w * h * 3
    while True:
        buf = rd.stdout.read(fs)
        if len(buf) < fs: break
        src = np.frombuffer(buf, np.uint8).reshape(1, h, w, 3).transpose(0, 3, 1, 2).astype(np.float32) / 255
        fgr, pha, *rec = sess.run(None, {"src": src, "r1i": rec[0], "r2i": rec[1], "r3i": rec[2], "r4i": rec[3],
                                         "downsample_ratio": ratio})
        wr.stdin.write((pha[0, 0] * 255).clip(0, 255).astype(np.uint8).tobytes())
        n += 1
        if n % 300 == 0: print(f"frames {n}", file=sys.stderr)
    wr.stdin.close(); wr.wait(); rd.wait()
    if wr.returncode: raise RuntimeError("ffmpeg write failed")
    print(f"done {n} frames -> {out}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inp"); ap.add_argument("out")
    ap.add_argument("--engine", default="auto", choices=["auto", "apple", "rvm"])
    ap.add_argument("--seconds", type=float, default=None)
    a = ap.parse_args()
    order = ["apple", "rvm"] if a.engine == "auto" else [a.engine]
    for eng in order:
        try:
            {"apple": apple, "rvm": rvm}[eng](a.inp, a.out, a.seconds)
            print(f"engine: {eng}", file=sys.stderr)
            return
        except Exception as e:
            print(f"{eng} failed: {e}", file=sys.stderr)
    sys.exit("no cutout engine worked")


if __name__ == "__main__":
    main()

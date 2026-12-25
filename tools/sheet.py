"""Overview image for a footage index: three frames per clip with its name, so clips can be chosen by eye."""
import sys, json, os
from PIL import Image, ImageDraw, ImageFont
idx, out = sys.argv[1], sys.argv[2]
clips = json.load(open(idx))["clips"]
font = ImageFont.truetype(os.path.join(os.path.dirname(__file__), "../assets/fonts/Montserrat.ttf"), 20)
TH, PAD, ROWH, PER = 300, 8, 300 + 62, 30
pages = []
for p in range(0, max(1, len(clips)), PER):
    part = clips[p:p + PER]
    cols = 3
    cellw = 3 * 175 + 2 * 4 + PAD * 2
    rows = (len(part) + cols - 1) // cols
    im = Image.new("RGB", (cols * cellw, max(1, rows) * ROWH), "#111")
    d = ImageDraw.Draw(im)
    for i, c in enumerate(part):
        x0, y0 = (i % cols) * cellw + PAD, (i // cols) * ROWH
        for k, t in enumerate(c["thumbs"]):
            try:
                th = Image.open(t); th.thumbnail((175, TH)); im.paste(th, (x0 + k * 179, y0 + 4))
            except Exception: pass
        d.text((x0, y0 + TH + 8), f'{p + i + 1}. {c["name"][:44]}', fill="#fff", font=font)
        d.text((x0, y0 + TH + 32), f'{c["duration"]}s {c["width"]}x{c["height"]} {c["subject"]} | {", ".join(c["labels"][:4])}'[:60], fill="#9c9", font=font)
    o = out if p == 0 else out.replace(".jpg", f"-{p // PER + 1}.jpg")
    im.save(o, quality=82); pages.append(o)
print("\n".join(pages))

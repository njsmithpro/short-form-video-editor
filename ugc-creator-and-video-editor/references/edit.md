# The edit

You (the AI) do the edit. `<skill>/scripts/stitch.py` lays the B-roll over the talking take, adds the captions and sets the sound level. The user doesn't need a video app or a Mac.

## Where to run it
- **Higgsfield's cloud computer** (the `sandbox_exec` tool). The normal way. It already has ffmpeg, Pillow and faster-whisper. It used no credits when we tested it; check the balance before and after anyway.
- **The user's own computer**, if you can run commands there and it has ffmpeg, Pillow and faster-whisper.
- **Neither?** Give the user the shot list with times and the caption lines, and they put it together in any editing app.

## Steps
1. **Make a folder and bring the clips in.** `curl` each clip's link into it: `talking.mp4`, `broll-pour.mp4` and so on. Get the caption font too: `curl -sfLo TikTokSans.ttf https://raw.githubusercontent.com/njsmithpro/short-form-video-editor/main/assets/fonts/TikTokSans.ttf`. No font? It uses Montserrat.
2. **Copy in `stitch.py`** exactly as it is. On the cloud computer you can fetch it: `curl -sfLO https://raw.githubusercontent.com/njsmithpro/short-form-video-editor/main/ugc-creator-and-video-editor/scripts/stitch.py`
3. **Write `plan.json`.**

```json
{"base": "talking.mp4",
 "script": "The exact words, start to finish.",
 "shots": [
  {"clip": "talking.mp4", "say": "The exact"},
  {"clip": "broll-pour.mp4", "say": "start to", "in": 0.6, "crop": 1.15, "focus": [0.5, 0.6]}],
 "cut": [[4.1, 4.6]]}
```
- `say`: the first few words of the line where that shot starts. Shots go in script order. Start and finish on the face.
- `in`: how many seconds into the B-roll clip to start.
- `crop`: 1 is the full frame, 1.28 is closer. `focus`: which part to keep, across then down, 0 to 1.
- `cut`: dead air to take out of the talking take. The script prints the long pauses on the first run. Leave a pause that's there for effect.

4. **Run it:** `python3 stitch.py plan.json ad.mp4`. A 15 second ad takes about a minute, so run it in the background and check back.
5. **Look at `check.jpg`.** Every caption and both sides of every cut, with the safe area drawn as a yellow box.
6. **Fix and run again** until the list below passes. Then upload the file and give the user the link.

## Caption and crop guide
- The frame is 1080x1920. Keep faces, products and words inside x 120 to 888 and y 288 to 1248. Outside that, the app's buttons cover them.
- Captions: up to 4 words, white with a black outline, one fixed spot low in that box. The script does this.
- **Caption on a face or a label? Move the shot, not the caption.** Use `crop` with a higher second `focus` number to lift the picture up.
- Never crop a head, a hand or the label in half.
- Any shot over 3.5 seconds needs a reason to stay. The person talking is a good reason.
- Use each bit of footage once.

## Before you hand it over
- [ ] Every caption is spelt right and lands on its word
- [ ] No caption covers a face or a label
- [ ] Each B-roll shot shows what's being said at that moment
- [ ] No odd face at the start or end of a clip
- [ ] The label is right all the way through
- [ ] The user has watched it with the sound on

You can check pictures and words, but you may not be able to hear it. Say so, and ask the user to listen.

Want zooms, highlights, split screens or the person cut out of their background? That's the separate `short-form-video-editor` skill.

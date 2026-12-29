# The edit

You (the AI) do the edit. `<skill>/scripts/stitch.py` lays the B-roll over the talking take, adds the captions and sets the sound level. **It won't cut or zoom the talking where people can see it.** If it stops and says so, don't work round it. The user doesn't need a video app or a Mac.

## Where to run it
- **Higgsfield's cloud computer** (the `sandbox_exec` tool). The normal way. It already has ffmpeg, Pillow and faster-whisper. It used no credits when we tested it; check the balance before and after anyway.
- **The user's own computer**, if you can run commands there and it has ffmpeg, Pillow and faster-whisper.
- **Neither?** Give the user the shot list with times and the caption lines, and they put it together in any editing app.

## Steps
1. **Make a folder and bring the clips in.** `curl` each clip's link into it: `talking.mp4`, `broll-pour.mp4` and so on. Get the caption font too: `curl -sfLo TikTokSans.ttf https://raw.githubusercontent.com/njsmithpro/short-form-video-editor/main/assets/fonts/TikTokSans.ttf`. No font? It uses Montserrat.
2. **Copy in `stitch.py`** exactly as it is. On the cloud computer you can fetch it: `curl -sfLO https://raw.githubusercontent.com/njsmithpro/short-form-video-editor/main/ugc-creator-and-video-editor/scripts/stitch.py`
   For `join.py`, use the same link with `join.py` on the end.
   **Used prompt 8 to carry on from a good part?** Join the two parts first with `join.py`, from the same folder, and call the result `talking.mp4`: `python3 join.py talking.mp4 take1.mp4:0-19.4 carry-on.mp4`. The voice only comes from that file.
3. **Write `plan.json`.**

```json
{"base": "talking.mp4",
 "script": "The exact words, from start to end, then finish.",
 "shots": [
  {"clip": "talking.mp4", "say": "The exact"},
  {"clip": "broll-pour.mp4", "say": "from start", "in": 0.6, "crop": 1.15, "focus": [0.5, 0.6]},
  {"clip": "talking.mp4", "say": "then finish"}]}
```
- `say`: the first few words of the line where that shot starts. Shots go in script order, and each one stays up until the next one starts. Start and finish on the face.
- `in`: how many seconds into the B-roll clip to start.
- `crop`: 1 is the full frame, 1.28 is closer. `focus`: which part to keep, across then down, 0 to 1. The talking take gets one crop for the whole ad.
- `cut`: leave it out. People pause, and that's fine. If one pause really drags, put a B-roll shot over it and cut the pause under that: `"cut": [[4.1, 4.6]]`. The script refuses a cut that isn't hidden.
- `"whole": true`: keeps the start and end of the talking clip. Without it, the ad starts on the first word and ends just after the last, which is what you want for UGC.

4. **Run it:** `python3 stitch.py plan.json ad.mp4`. A 15 second ad takes about a minute, so run it in the background and check back.
5. **Look at `check.jpg`.** Every caption and both sides of every cut, with the safe area drawn as a yellow box. Read what it printed too. "JUMP" means the picture skips while they're talking. **It's a warning, not a stop,** and it can miss one on handheld video, so step through it yourself as well.
6. **Fix and run again** until the list below passes. Then upload the file and give the user the link.

## Caption and crop guide
- The frame is 1080x1920. Keep faces, products and words inside x 120 to 888 and y 288 to 1248. Outside that, the app's buttons cover them.
- Captions: up to 4 words, white with a black outline, one fixed spot low in that box. The script does this.
- **Caption on a face or a label? Move the shot, not the caption.** Use `crop` with a higher second `focus` number to lift the picture up, the same on every talking shot.
- Never crop a head, a hand or the label in half.
- The talking can stay on screen as long as it likes. Never cut away just to keep it moving.
- Use each bit of footage once.

## Before you hand it over
- [ ] The talking is one shot: no jumps, no zooms, the phone never changes place
- [ ] You see their face and the product together, and it was picked up (or shown) on screen. Skip this for an app or service
- [ ] Every caption is spelt right and lands on its word
- [ ] No caption covers a face or a label
- [ ] Each B-roll shot shows what's being said at that moment
- [ ] No odd face at the start or end of a clip
- [ ] The label is right all the way through
- [ ] The user has watched it with the sound on

You can check pictures and words, but you may not be able to hear it. Say so, and ask the user to listen.

Don't add zooms, music or an end card. Editing real footage, and want zooms, highlights or split screens? That's the separate `short-form-video-editor` skill.

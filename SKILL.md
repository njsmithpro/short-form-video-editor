---
name: short-form-video-editor
description: Plan and prompt AI UGC clips (Muse Video 2), then edit short-form vertical video (TikTok, Reels, Shorts, paid social ads) from a script or voiceover plus footage. Use for "edit this", "make a video from this footage", "add captions", "native TikTok text", "punch-ins", "add sound effects", "B-roll over a voiceover", "green screen me", "cut me out of the background", or "split-screen". Renders a finished 9:16 video with word-timed captions, cuts, zooms, highlights and sound effects, all on the user's own Mac.
---

# Short-form video editor

**Part 1: make UGC clips with Muse.** No clips yet? Follow `references/ai-ugc-ads.md`. Example camera angles are in `examples/angles/`.
**Part 2: edit the video.** Got clips, AI or real? Everything below.

In this file `<skill>` means the folder that holds this SKILL.md.

**Read when it applies:** `references/edit-rules.md` before planning any edit. `references/ai-ugc-ads.md` when the clips still need making with AI. `references/polished-talking-head.md` when a presenter wants a polished edit.

```bash
node "<skill>/tools/ve.mjs" build <plan.json>
```

You write an **edit plan** (JSON). The tool times every word of the voiceover, cuts and re-crops each clip around its subject with ffmpeg, bakes zooms and highlights, then HyperFrames adds captions, text and sound, and ffmpeg masters the audio. Output lands in `renders/<title>/` next to the plan.

**First use (onboarding):** if `<skill>/.venv` does not exist, set the user up before editing. Assume they have never used a terminal.
1. Say in plain words what is needed: a Mac with Apple Silicon, Node.js 22+, ffmpeg, Python 3.10 to 3.13, Apple's command line tools, and HyperFrames (the part that draws captions and text). It is free, needs a few GB of space and takes a few minutes.
2. Check what is already there (`node -v`, `ffmpeg -version`, `python3 --version`, `xcode-select -p`). List only what is missing, with the one command for each from `README.md`, and ask before installing.
3. Run `<skill>/setup.sh` once (`install.sh` runs it too). HyperFrames has no separate install: it downloads itself through `npx` on the first build. Say so, so the first build's wait is not a surprise.
4. Finish by asking for their clips and a script.

## Rules

1. **Rights.** Only use footage, music and sound the user owns or has licensed. A downloaded ad or video is reference for structure and pacing only: never its footage, voice, music or wording. The tool refuses folders named for reference or competitor ads.
2. **Nothing gets posted.** Do not upload or publish a render. Show the user the file and wait.
3. **Run outside the sandbox.** In Codex and other sandboxed agents, `ve.mjs`, `tighten.py`, `setup.sh` and `install.sh` need the graphics chip, the internet and a hidden Chrome. Ask the user to approve running them outside the sandbox before the first one. If they said not to ask questions, request the approval anyway; it is a permission, not a question. Do not rebuild the edit by hand with other tools because the sandbox blocked it.
4. **Look before you say it is done.** After every build, open the `qc/contact-*.jpg` sheets the tool prints, check them (list below), fix and rebuild.

## The loop

1. **Footage.** `node <skill>/tools/ve.mjs index <folder>` writes `ve-index/index.json` and `index.jpg` (three frames per clip with name, length and labels) in the current folder. Look at `index.jpg` and pick clips by what is in them.
2. **Voiceover.** Use the user's recording (`"voiceover": {"file": "..."}`). Otherwise `{"tts": true}` makes a voice on this Mac: say in your report that it is a placeholder.
3. **Plan.** One shot per phrase. Each shot's `say` is the first few words of the line it covers, exactly as in the script; the cut lands on that word. Clip paths are relative to the plan file.
4. **Draft.** `ve.mjs build plan.json --draft`. Look at the sheets.
5. **Final.** `ve.mjs build plan.json`. You get the video, a no-captions copy, an `.srt`, `edit.json` (what was built) and `qc/`.
6. **Second pair of eyes.** If you can run a separate agent, give it the render, the plan and the user's feedback (not your conclusions) and ask it to check every cut point, captions, framing, repeated footage and audio gaps. Otherwise do that check yourself with `check-cuts.sh`.
7. **Report:** where the file is, the tool's warnings, and what you would change. Short.

## Editing rules that work

The short version. `references/edit-rules.md` has the full set, with the line test to run on every line.

- **Hook first.** The first frame already shows something happening. Hook text is optional: add it only when the user asks for it or the opening makes no sense without it. Two to three cuts in the first 2 seconds.
- **Every shot moves:** a push-in on the focal point, a punch-in on a word, or a straight cut to a clip that has movement in it. No frozen-looking shots. The tool alternates push and punch unless the plan says otherwise.
- **The picture shows what the line says** at that moment. Watch the clip before using it.
- **Short shots.** The tool warns above 3.5 s without a cut-in.
- **Tight voiceover.** No dead gaps (the tool trims pauses). Write tricky words phonetically for the placeholder voice.
- **Captions:** one style and one place for the whole video. If a shot puts a face or product under them, re-crop that shot with `focus` / `reframe` rather than moving the captions. Each one should stay up at least 0.35 s; the tool joins shorter ones and warns if it cannot.
- **No fake motion:** no ping-pong or reversed clips, no visible repeats, no still with a drift zoom where real footage is needed.
- **Sound effects** on punch-ins, text pops and about half the cuts, never every cut.

## The plan

See `examples/plan.json`. Top level:

| Field | Meaning |
|---|---|
| `title` | Names the output folder and files |
| `script` | The words. Captions use this spelling |
| `voiceover` | `{"file": "..."}` or `{"tts": true}`. `tighten: false` keeps pauses |
| `hook` | Optional. `{"text", "until", "y", "size", "look"}`. On screen from frame 0. `look`: `stroke`, `box` or `pill` |
| `shots` | The cut list, below |
| `cta` | `{"text"}` over the last shot |
| `text` | Extra lines: `[{"text", "start", "end", "y", "size", "look"}]` |
| `style`, `overrides` | A style name or `.json` file, and single settings changed for this edit |
| `emphasis` | Words to colour (needs `captions.emphasisColor` in the style) |
| `music` | `{"file", "volume", "licence"}`. The licence note is required |
| `layout` | `{"type": "split", "seam": 900, "bottom": {"clip", "in"}}` |
| `captions`, `sfx` | `false` turns them off |

Each shot:

| Field | Meaning |
|---|---|
| `clip`, `in` | Video file, and where in it to start (seconds) |
| `say` | First words of the line it covers. Or fixed `start` / `dur` |
| `zoom` | `push`, `pull`, `punch`, `none`, or `{"type": "punch", "at": "a word or seconds", "to": 1.14}` |
| `focus` | `[x, y]` 0 to 1 in the clip. That point is placed in the middle of the frame, about 40% down. Use it when the automatic pick is wrong, or to move a face up clear of the captions |
| `reframe` | 1 to 1.3 to crop tighter; `false` stops the auto re-crop |
| `highlight` | `{"type": "blur" or "dim", "at", "size", "from", "to"}` |
| `hide` | `[{"at": [x, y], "size": [w, h]}]` blurs a small still patch |
| `label` | Short text at the top during the shot |
| `captionY`, `sfx`, `speed` | Caption height for this shot (last resort, see Captions above); `"none"` or a sound id (`ve.mjs sfx <word>`); playback speed |

Formats: voiceover over B-roll (default); split-screen (`layout`); talking head (below).

## Talking clips (real person or AI)

1. Cut the dead air first. Picture and sound are cut together, so the lips stay in sync:
   `"<skill>/.venv/bin/python" "<skill>/tools/tighten.py" talking.mp4 talking-tight.mp4`
   Add `--tight` when they want it "really tight". It prints what it kept and where the joins are in the new file. Put cuts or B-roll on those joins: when a `say` or `start` lands close to one, the build moves the cut exactly onto it. Keep the small `.joins.json` file next to the clip, that is how it knows. Add `--drop 12.4-15.0` to remove a flubbed line, using times from the original clip. `soft_pauses_left_to_drop` lists quiet gaps it kept; add the ones you do not want as `--drop` and run it again.
2. In the plan use the tight clip as the voice, `"voiceover": {"file": "talking-tight.mp4", "tighten": false}`, and as the `clip` of every shot where the person is on screen.
3. For those shots leave `in` and `speed` out. The tool keeps the lips in step with the voice by itself.
4. Lay B-roll shots over the lines they match. Sound in B-roll clips is dropped. Using two different parts of one clip is fine; showing the same part twice is not.
5. Give the plan a `script` with the correct words, even for a recorded voice. The recogniser can mishear, and captions use the script's spelling. No script from the user? Get the words first, fix names and odd words by sense, and tell the user which ones you changed:
   `ffmpeg -i talking-tight.mp4 -vn -ac 1 -ar 16000 voice.wav && "<skill>/.venv/bin/python" "<skill>/tools/transcribe.py" voice.wav words.json`
6. If the video ends on the person, it stops with their last word. Still look at the very first and last frames for an odd face, and use `--drop` or B-roll on it.

Other helpers: `tools/check-cuts.sh video.mp4 folder edit.json 2.4,7.1` saves a frame either side of every cut. Pass the `edit.json` the build wrote, then the `joins_in_new_file` times from `tighten.py`, because those joins sit inside shots. `tools/phonepass.py in.mp4 out.mp4 soft` makes generated clips look more like a phone upload.

## What to check on the contact sheets

The yellow box is the text-safe area.

- Frame 0: action already happening, nothing warped.
- If there is hook text, keep it clear of the face (move it with `hook.y`).
- Captions and labels inside the box, readable, off faces and products, in the same place across cuts.
- The subject sits around the centre and does not jump across cuts.
- Each line shows the right picture, and punch-ins land on the intended word (`edit.json` lists times).
- No logos, badges or private details in shot that should not be there.

## TikTok-style green screen (cut a person out, no green screen needed)

```bash
"<skill>/.venv/bin/python" "<skill>/tools/cutout.py" person.mp4 mask.mov --seconds 5   # test 5 s first, then drop --seconds
```

It writes a greyscale matte (white = person) using Apple Vision on the device. Make the matte **once per clip at full size** and keep it; do not rebuild or blur it heavily inside every render. Then put the person over a background:

```bash
nice -n 10 ffmpeg -i person.mp4 -i mask.mov -stream_loop -1 -i background.mp4 -filter_complex "\
[1:v]format=gray,gblur=sigma=1[m];[0:v]format=rgba[p];[p][m]alphamerge,scale=-2:1250[fg];\
[2:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30[bg];\
[bg][fg]overlay=(W-w)/2:H-h:shortest=1,format=yuv420p[v]" \
  -map "[v]" -map "0:a?" -c:v libx264 -crf 17 -c:a aac -shortest greenscreen.mp4
```

For a still image as the background, replace `-stream_loop -1 -i background.mp4` with `-loop 1 -i background.png`. Change `scale=-2:1250` to size the person. Use `greenscreen.mp4` as a `clip` in a plan.

## Editing by hand

`renders/<title>/project/` is a HyperFrames project. `npx hyperframes@0.9.77 preview` inside it opens a timeline for captions, text and audio. Shots, crops and zooms are changed in the plan, then rebuilt.

## Limits

- The re-crop holds one position per shot; it does not follow a moving subject.
- `hide` only works when the camera is still.
- Sound levels are measured, not listened to. Ask the user to listen.
- `tighten.py` cuts pauses, not filler words. Use `--drop` for those.

## Claude or ChatGPT

The same folder works in Claude Code and in Codex (OpenAI's coding agent, part of ChatGPT plans). The agent must be able to run commands on the user's Mac and look at images, so a normal web or phone chat cannot run it.

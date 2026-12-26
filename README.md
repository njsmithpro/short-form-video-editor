# UGC Creator and Video Editor: free skill for Claude and ChatGPT

Tell it who your avatar is and give it a photo of your product. It makes the person, films them with your product, adds the extra shots, then edits the finished ad with captions.

**[Download the skill (zip)](https://github.com/njsmithpro/short-form-video-editor/releases/latest/download/ugc-creator-and-video-editor.zip)**, then follow the steps in **[START-HERE.md](START-HERE.md)**.

- **No Mac needed.** The pictures, clips and edit are made on Higgsfield's computers.
- **It asks about your avatar:** age, male or female, where they're from, how strong the accent is, where they're filming and what they're like. It works out the rest.
- **You need** Claude or ChatGPT, and a [Higgsfield](https://higgsfield.ai?fpr=nick-d5a1da) account with credits. That's my affiliate link, so I get a commission if you buy through it.

Shared by Nick, [Nick Smith On AI](https://www.youtube.com/@nicksmithonai).

---

# Extra: the full video editor (Mac only)

Want zooms, highlights, split screens, sound effects or a person cut out of their background? That's `short-form-video-editor`. It's free and runs on your Mac. The rest of this page is about it.

Give it a script or voiceover and your clips. It gives back a finished 9:16 video with word-timed captions, cuts, punch-ins, highlights and sound effects, plus a contact sheet so you (and Claude) can check it.

Works in Claude Code and Codex.

**[Download the editor (zip)](https://github.com/njsmithpro/short-form-video-editor/releases/latest/download/short-form-video-editor.zip)** (the UGC skill is inside too), unzip it, then open [START-HERE.md](START-HERE.md).

## What you need

- A Mac with Apple Silicon (M1 or newer)
- [Claude Code](https://claude.com/claude-code) or OpenAI's Codex, in the desktop app or the Terminal
- Node.js 22+, ffmpeg, Python 3.10 to 3.13, and Apple's command line tools (Swift):

```bash
brew install node ffmpeg python@3.12   # or uv instead of python
xcode-select --install
```

## Install

New to this? Use **[START-HERE.md](START-HERE.md)**. It has a message to paste into Claude or ChatGPT that does the setup with you.

By hand, from inside this folder:

```bash
bash install.sh claude     # or: chatgpt, or: both
```

This puts one copy in `~/short-form-video-editor`, links it into `~/.claude/skills` and/or `~/.agents/skills`, then runs `setup.sh`. Setup creates a `.venv` (about 700 MB of speech and voice packages), downloads the free sound kit (about 120 MB) and compiles two small Swift programs.

The first build also downloads what it needs once: HyperFrames (through `npx`), a headless Chrome, a speech-recognition model and, if you use the placeholder voice, a voice model. Allow about 5 GB of disk.

## Use

Open Claude Code or Codex in a folder with your clips and say what you want:

> Edit these clips into a 20 second Reel. Here is my script: ...

> Add captions and punch-ins to talking.mp4.

> Cut me out of the background and put me over this screenshot.

Or run it yourself:

```bash
VE=~/short-form-video-editor/tools/ve.mjs
node $VE help
node $VE index ./footage          # what is in your clips
node $VE build plan.json --draft  # quick look
node $VE build plan.json          # final

# cut the dead air out of a talking clip, lips stay in sync
~/short-form-video-editor/.venv/bin/python ~/short-form-video-editor/tools/tighten.py talking.mp4 talking-tight.mp4
```

To try the example, copy `examples/plan.json` next to a `footage/` folder, put in your own clips and change the file names.

## Privacy and cost

Editing, transcription, voice and the person cutout run on your Mac. The tool calls no paid API and does not upload your footage. It turns HyperFrames' anonymous usage telemetry off for its own calls; if you run `npx hyperframes` yourself, `npx hyperframes telemetry disable` does the same. It does use the internet to fetch its parts, and the rendered page loads the GSAP animation library from a public CDN, so builds need a connection. (Your AI agent is separate: what it reads and what it costs depend on your own plan.)

## Settings

| Variable | What it changes |
|---|---|
| `VE_OUT` | Where renders go (default: `renders/` next to the plan) |
| `VE_INDEX` | Where the footage index goes (default: `./ve-index`) |
| `VE_PYTHON` | A different Python (default: the skill's `.venv`) |
| `VE_SFX_DIR` | A different sound kit folder |

Looks live in `styles/`. `native-tiktok.json` is the base; copy `example-style.json` for your own.

## Other platforms

The editor is tested on Apple Silicon only. Two parts are Apple-specific: word timing (`tools/transcribe.py`, uses MLX) and subject detection (`tools/subject.swift`, uses Apple Vision). To run elsewhere, replace those two with tools that write the same JSON. The person cutout already has a fallback for other systems: `pip install -r tools/cutout-requirements.txt`, then `python3 tools/cutout.py in.mp4 mask.mov --engine rvm`.

## Using it

Free to use, including for videos and ads that earn money. Please don't resell the skill itself. The parts below keep their own licences.

## Credits and licences of the parts

| Part | Licence |
|---|---|
| [HyperFrames](https://github.com/heygen-com/hyperframes) (rendering) | See its repository |
| [SFX Kit by Wyzowl](https://github.com/wyzowl/sfx-kit) (downloaded by setup) | CC0 |
| TikTok Sans and Montserrat fonts (`assets/fonts/`) | SIL Open Font License, texts included |
| [Parakeet TDT 0.6B v3](https://huggingface.co/mlx-community/parakeet-tdt-0.6b-v3) (word timing) | See its model card |
| Kokoro voices (placeholder voiceover) | See the model's own page |
| [Robust Video Matting](https://github.com/PeterL1n/RobustVideoMatting) (optional cutout fallback, downloaded on first use) | GPL-3.0 |
| GSAP (animation, loaded from a CDN) | See gsap.com |

Not affiliated with TikTok, Meta, YouTube, Apple, Anthropic, OpenAI or Higgsfield.

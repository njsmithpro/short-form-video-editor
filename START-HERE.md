# Start here

There are two skills. Most people only need the first.

1. **UGC Creator and Video Editor** (`ugc-creator-and-video-editor`): makes your avatar, films them with your product and edits the ad. No Mac needed.
2. **Short-form video editor** (`short-form-video-editor`): a bigger editor for zooms, highlights, cut-outs and sound effects. Needs a Mac.

# 1. UGC Creator and Video Editor

**[Download the zip](https://github.com/njsmithpro/short-form-video-editor/releases/latest/download/ugc-creator-and-video-editor.zip)** and don't unzip it.

You'll need a [Higgsfield](https://higgsfield.ai?fpr=nick-d5a1da) account with credits for the pictures and clips. That's my affiliate link, so I get a commission if you buy through it.

## In Claude

1. In settings, make sure "Code execution and file creation" is on.
2. Go to **Plugins**, press **Add**, then **Upload plugin**, and pick the zip. No Plugins button, or it won't take the zip? Go to **Customize**, then **Skills**, press **+**, **Create skill**, **Upload a skill**.
3. Go to **Connectors**, add a **custom connector**, paste `https://mcp.higgsfield.ai/mcp` and sign in.
4. Start a new chat, add a photo of your product and paste this:

> Use the ugc-creator-and-video-editor skill. Make me a UGC video for my product. Start by asking about my avatar. Tell me what it costs before you make anything.

## In ChatGPT

Use OpenAI's **Codex** app.

1. Unzip the file and open the folder in Codex as a project.
2. Paste this:

> Copy the ugc-creator-and-video-editor folder into .agents/skills in my home folder, then connect the Higgsfield MCP server at https://mcp.higgsfield.ai/mcp and help me sign in.

3. Restart Codex, add a photo of your product and paste the same message as step 4 above.

Buttons move around. If yours look different, send your AI a screenshot and ask where to click.

# 2. The full video editor (Mac)

One install sets up both skills. It works with **Claude** and **ChatGPT**. Follow one section below, or both.

## What you need

- A **Mac with an Apple chip** (M1 or newer). Windows and older Intel Macs are not supported yet.
- About 5 GB of free space and a decent connection for the first setup.
- A Claude or ChatGPT plan that includes their coding agent. Check your plan before you start.

The editor is free.

**A normal chat on the website or your phone won't work.** The editor has to run on your Mac, so you need the desktop app or the Terminal version.

## Before you install

Unzip the download and leave the `short-form-video-editor` folder in **Downloads**.

## Install in Claude

1. Install the Claude desktop app from [claude.com/download](https://claude.com/download), sign in and open the **Code** tab. Already use Claude Code in the Terminal? That works too.
2. Start a new **local** session and choose the `short-form-video-editor` folder.
3. Paste this:

> Read START-HERE.md and SKILL.md in this folder. Set this skill up for Claude on my Mac. First check what is missing and tell me in plain English. Ask me before you install anything. Then run `bash install.sh claude`, and tell me when it is ready. I have never used a terminal.

4. When it says it's ready, start a new session in the folder with your clips. Type `/short-form-video-editor`, or just ask for an edit.

## Install in ChatGPT

1. Install the ChatGPT desktop app from [chatgpt.com/download](https://chatgpt.com/download), sign in and open **Codex**. The Codex command in the Terminal works too.
2. Open the `short-form-video-editor` folder as your project.
3. Paste this:

> Read START-HERE.md and SKILL.md in this folder. Set this skill up for Codex on my Mac. First check what is missing and tell me in plain English. Ask me before you install anything. Then run `bash install.sh chatgpt`, and tell me when it is ready. I have never used a terminal.

4. It will ask permission to run things **outside the sandbox**. Say yes for this skill's commands. The sandbox blocks the graphics chip and the internet, and the editor needs both.
5. When it says it's ready, open the folder with your clips. Type `$short-form-video-editor` (or `@` and pick it from the list), or just ask for an edit.

**Want both?** Use either prompt and change the last word of the command to `both`. They share one copy.

## Your first edit

Put your clips in a new folder, open it in the app and paste one of these.

**You have a talking clip and some extra shots**

> Use the short-form-video-editor skill. Edit the clips in this folder into one vertical ad. Use the talking clip as the base and lay the silent clips over the top where they match the words. Cut it really tight, like a TikTok. Trim any odd faces at the start and end. Add captions. Show me the contact sheet before you say it is done.

**You have clips and a script**

> Use the short-form-video-editor skill. Make a 20 second vertical video from the clips in this folder. Here is my script: [paste it]. Use a placeholder voice for now.

**You have nothing yet**

> Use the ugc-creator-and-video-editor skill. Make me a UGC video for [your product]. Start by asking about my avatar. Tell me what it costs before you make anything.

That skill edits its own ads, so you don't need this one for them. Its talking shot stays in one piece.

## Asking for changes

Say the time and what you want: "At 0:07 show the product when he says ginger" works far better than "make it better".

## If something goes wrong

| What you see | What to do |
|---|---|
| The app can't find the skill | Close and reopen it, then start a new session |
| "Node.js / ffmpeg / Swift is missing" | Ask it to install the missing part, and say yes when it checks with you |
| "permission denied" | Use `bash install.sh claude` (or `chatgpt`), with the word `bash` in front |
| ChatGPT mentions the sandbox, Metal, no internet or a file it can't write | Say: "Run that command again outside the sandbox", then approve it |
| Lips don't match the voice | Say: "The lips are out of sync. Remove `in` and `speed` from the talking shots and rebuild" |
| Anything else | Paste the error into the chat and say "fix this" |

## Update or remove it

- **Update:** download the new version and run the same install prompt again. Styles you added under your own file names stay. Changes to the files that came with it are replaced.
- **Remove:** delete `short-form-video-editor` from your home folder, and the skill names from `~/.claude/skills` and `~/.agents/skills`. Your videos aren't touched.

## Your privacy

Editing happens on your Mac. Claude or ChatGPT still sees what it reads to do the job, such as your script and frames from your clips. Nothing gets posted.

Made by Nick, [Nick Smith On AI](https://www.youtube.com/@nicksmithonai).

#!/usr/bin/env bash
# Installs the skill for Claude Code, Codex (ChatGPT) or both.
# usage: ./install.sh claude | chatgpt | both
# One real copy goes in ~/short-form-video-editor. Each app gets a link to it.
set -euo pipefail
NAME="short-form-video-editor"
SRC="$(cd "$(dirname "$0")" && pwd -P)"
DEST="$HOME/$NAME"
fail() { echo "install: $1" >&2; exit 1; }

case "${1:-}" in
  claude)          DIRS=("$HOME/.claude/skills");;
  chatgpt|codex)   DIRS=("$HOME/.agents/skills");;
  both)            DIRS=("$HOME/.claude/skills" "$HOME/.agents/skills");;
  *) echo "usage: ./install.sh claude | chatgpt | both"; exit 1;;
esac
# Two skills: the editor, and the UGC creator that sits inside it.
SKILLS=("$NAME" "ugc-creator-and-video-editor")
target() { if [ "$1" = "$NAME" ]; then echo "$DEST"; else echo "$DEST/$1"; fi; }

# The UGC skill used to be called muse-ugc-creator. Take away our old link so it does not show up twice.
for dir in "${DIRS[@]}"; do
  old="$dir/muse-ugc-creator"
  if [ -L "$old" ] && [ "$(readlink "$old")" = "$DEST/muse-ugc-creator" ]; then rm "$old"; fi
done

# Check before changing anything: never replace something we did not make.
for dir in "${DIRS[@]}"; do for s in "${SKILLS[@]}"; do
  link="$dir/$s"
  if [ -L "$link" ]; then
    [ "$(readlink "$link")" = "$(target "$s")" ] || fail "$link already points somewhere else. Move it, then run this again."
  elif [ -e "$link" ]; then
    fail "$link already exists. Move or rename it, then run this again."
  fi
done; done
if [ -e "$DEST" ] && [ ! -f "$DEST/tools/ve.mjs" ]; then
  fail "$DEST exists and is not this skill. Move or rename it, then run this again."
fi

if [ "$SRC" != "$(cd "$DEST" 2>/dev/null && pwd -P || true)" ]; then
  mkdir -p "$DEST"
  # Keeps your own added styles, the sound kit and the Python setup when you update.
  rsync -a --exclude .venv --exclude sfx --exclude tools/bin --exclude .git "$SRC/" "$DEST/"
fi
bash "$DEST/setup.sh"
for dir in "${DIRS[@]}"; do for s in "${SKILLS[@]}"; do
  link="$dir/$s"
  mkdir -p "$dir"
  [ -L "$link" ] || ln -s "$(target "$s")" "$link"
  echo "Linked: $link"
done; done
echo
echo "Installed. Close and reopen the app, then say one of these:"
echo "  Use the ugc-creator-and-video-editor skill to make a UGC video for my product."
echo "  Use the short-form-video-editor skill to edit the clips in this folder."

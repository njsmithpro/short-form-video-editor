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
  claude)          LINKS=("$HOME/.claude/skills/$NAME");;
  chatgpt|codex)   LINKS=("$HOME/.agents/skills/$NAME");;
  both)            LINKS=("$HOME/.claude/skills/$NAME" "$HOME/.agents/skills/$NAME");;
  *) echo "usage: ./install.sh claude | chatgpt | both"; exit 1;;
esac

# Check before changing anything: never replace something we did not make.
for link in "${LINKS[@]}"; do
  if [ -L "$link" ]; then
    [ "$(readlink "$link")" = "$DEST" ] || fail "$link already points somewhere else. Move it, then run this again."
  elif [ -e "$link" ]; then
    fail "$link already exists. Move or rename it, then run this again."
  fi
done
if [ -e "$DEST" ] && [ ! -f "$DEST/tools/ve.mjs" ]; then
  fail "$DEST exists and is not this skill. Move or rename it, then run this again."
fi

if [ "$SRC" != "$(cd "$DEST" 2>/dev/null && pwd -P || true)" ]; then
  mkdir -p "$DEST"
  # Keeps your own added styles, the sound kit and the Python setup when you update.
  rsync -a --exclude .venv --exclude sfx --exclude tools/bin --exclude .git "$SRC/" "$DEST/"
fi
bash "$DEST/setup.sh"
for link in "${LINKS[@]}"; do
  mkdir -p "$(dirname "$link")"
  [ -L "$link" ] || ln -s "$DEST" "$link"
  echo "Linked: $link"
done
echo
echo "Installed. Close and reopen the app, then say:"
echo "  Use the short-form-video-editor skill to edit the clips in this folder."

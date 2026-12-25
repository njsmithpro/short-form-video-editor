#!/usr/bin/env bash
# One-time setup. Creates .venv, installs the Python packages, fetches the free sound kit
# and compiles the two Swift helpers. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")"

SFX_REPO="https://github.com/wyzowl/sfx-kit"
SFX_COMMIT="92780e7ab0cdfb557497a988089c47f46e8c7412"

fail() { echo "setup: $1" >&2; exit 1; }

[ "$(uname -s)" = "Darwin" ] && [ "$(uname -m)" = "arm64" ] || fail "this needs a Mac with Apple Silicon (see README.md, 'Other platforms')."
command -v node >/dev/null || fail "Node.js 22 or newer is missing (brew install node)."
[ "$(node -p 'parseInt(process.versions.node)')" -ge 22 ] || fail "Node.js 22 or newer is needed, found $(node -v)."
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || fail "ffmpeg is missing (brew install ffmpeg)."
command -v swiftc >/dev/null || fail "Swift is missing (xcode-select --install)."
command -v git >/dev/null || fail "git is missing (xcode-select --install)."

PY="${PYTHON:-}"
if [ -z "$PY" ]; then
  for c in python3.12 python3.13 python3.11 python3.10; do
    if command -v "$c" >/dev/null; then PY="$c"; break; fi
  done
fi
[ -x .venv/bin/python ] || [ -n "$PY" ] || command -v uv >/dev/null || fail "Python 3.10 to 3.13 is missing (brew install python@3.12, or brew install uv)."

echo "Python packages (into .venv)..."
if [ ! -x .venv/bin/python ]; then
  if [ -n "$PY" ]; then "$PY" -m venv .venv; else uv venv --quiet --seed --python 3.12 .venv; fi
fi
.venv/bin/python -m pip install --quiet --upgrade pip
.venv/bin/python -m pip install --quiet -r requirements.txt

if [ ! -f sfx/sfx-kit/sounds.json ]; then
  echo "Sound effects (CC0, about 120 MB)..."
  mkdir -p sfx
  git clone --quiet "$SFX_REPO" sfx/sfx-kit
  git -C sfx/sfx-kit checkout --quiet "$SFX_COMMIT"
fi

echo "Swift helpers..."
mkdir -p tools/bin
swiftc -O -suppress-warnings tools/subject.swift -o tools/bin/subject
swiftc -O -suppress-warnings tools/personmatte.swift -o tools/bin/personmatte

echo "Done. Try: node tools/ve.mjs help"

#!/usr/bin/env bash
# Saves a frame just before and just after every cut, so each join can be looked at.
# usage: check-cuts.sh video.mp4 out-folder [edit.json] [extra times, e.g. 2.4,7.1]
# The extra times are for joins inside a shot, such as the ones tighten.py prints.
# With the edit.json from a build it checks every cut. Without it, it guesses the cuts from the picture and can miss soft ones.
set -euo pipefail
[ $# -ge 2 ] && [ -f "$1" ] || { echo "usage: check-cuts.sh video.mp4 out-folder [edit.json] [extra times, e.g. 2.4,7.1]" >&2; exit 1; }
mkdir -p "$2"
if [ -n "${3:-}" ]; then
  node -e 'const e=JSON.parse(require("fs").readFileSync(process.argv[1]));for(const t of [...new Set(e.shots.map(s=>s.start))].filter(t=>t>0).sort((a,b)=>a-b))console.log(t)' "$3" > "$2/cuts.txt"
else
  ffmpeg -nostdin -i "$1" -vf "select='gt(scene,0.2)',showinfo" -an -f null - 2>&1 | { grep -o 'pts_time:[0-9.]*' || true; } | cut -d: -f2 > "$2/cuts.txt"
fi
if [ -n "${4:-}" ]; then printf '%s\n' "$4" | tr -d '[] ' | tr ',' '\n' | awk 'NF' >> "$2/cuts.txt"; sort -n -u -o "$2/cuts.txt" "$2/cuts.txt"; fi
i=0
while read -r t; do
  i=$((i+1)); n=$(printf %02d "$i")
  a=$(awk -v t="$t" 'BEGIN{v=t-0.05; print (v<0)?0:v}'); b=$(awk -v t="$t" 'BEGIN{print t+0.05}')
  ffmpeg -nostdin -v error -y -ss "$a" -i "$1" -ss "$b" -i "$1" -filter_complex "[0:v]scale=360:-2[a];[1:v]scale=360:-2[b];[a][b]hstack" -frames:v 1 "$2/cut-$n.jpg" || echo "skipped the cut at ${t}s"
done < "$2/cuts.txt"
echo "$i cuts. Left = before, right = after. Times are in $2/cuts.txt"

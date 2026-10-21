#!/usr/bin/env bash
# Time-normalised side-by-side: 12 evenly spaced frames from each video,
# reference on the top row pair, ours underneath, whatever the two durations are.
#   scripts/compare.sh <reference.mp4> <ours.mp4> <out.jpg>
set -euo pipefail
source "$(dirname "$0")/env.sh"
ref="$1"; ours="$2"; out="$3"
tmp="$(mktemp -d)"
strip() {
  local d; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1")
  ffmpeg -hide_banner -loglevel error -y -i "$1" -vf \
    "fps=12/$d,scale=320:-2,drawtext=text='$3 %{pts\\:hms}':x=6:y=6:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6,tile=6x2:padding=3:color=black" \
    -frames:v 1 "$tmp/$2.jpg"
}
strip "$ref" ref REF
strip "$ours" ours OURS
ffmpeg -hide_banner -loglevel error -y -i "$tmp/ref.jpg" -i "$tmp/ours.jpg" \
  -filter_complex "[1][0]scale2ref=iw:ow/mdar[b][a];[a][b]vstack" "$out"
rm -rf "$tmp"
echo "saved $out"

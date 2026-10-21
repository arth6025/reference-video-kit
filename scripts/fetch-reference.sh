#!/usr/bin/env bash
# Get the reference video into a project folder as reference.mp4.
#   scripts/fetch-reference.sh <url-or-local-file> <project-dir>
# Works with public x.com / twitter.com, linkedin.com, youtube.com, instagram.com links,
# or a local .mp4/.mov the user already downloaded.
set -euo pipefail
src="$1"; dir="$2"
source "$(dirname "$0")/env.sh"
mkdir -p "$dir"
out="$dir/reference.mp4"
[ -f "$out" ] && { echo "already have $out"; exit 0; }

if [ -f "$src" ]; then
  ffmpeg -hide_banner -loglevel error -y -i "$src" -c:v libx264 -preset veryfast -crf 18 -c:a aac "$out"
else
  yt-dlp --no-playlist --ffmpeg-location "$KIT_ROOT/bin" \
    -f "bv*[height<=1080]+ba/b[height<=1080]/bv*+ba/b" --merge-output-format mp4 \
    -o "$dir/reference.%(ext)s" --write-info-json "$src" \
    || { echo "DOWNLOAD_FAILED: the post may be private, login-only, or have no video."; exit 2; }
  [ -f "$out" ] || { f=$(ls "$dir"/reference.* | grep -v info.json | head -1); ffmpeg -hide_banner -loglevel error -y -i "$f" "$out"; rm -f "$f"; }
fi
ffprobe -v error -show_entries format=duration -of csv=p=0 "$out" >/dev/null && echo "saved $out"

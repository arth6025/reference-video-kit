#!/usr/bin/env bash
# Make the file you upload to Frame.io: the reference on the left, ours on the right,
# with the same timecode and frame number printed under both.
#   scripts/review-copy.sh <reference.mp4> <ours.mp4> <out.mp4>
#   scripts/review-copy.sh <reference.mp4> - <out.mp4>          reference only, to mark up before building
set -euo pipefail
source "$(dirname "$0")/env.sh"
ref="$1"; ours="$2"; out="$3"
dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
fps() { ffprobe -v error -select_streams v:0 -show_entries stream=r_frame_rate -of csv=p=0 "$1" | tr -d ','; }
FONT=""
for f in /System/Library/Fonts/Menlo.ttc /usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf; do [ -f "$f" ] && { FONT=":fontfile=$f"; break; }; done
main="$ours"; [ "$ours" = "-" ] && main="$ref"
FPS="$(fps "$main")"
bar="drawtext=timecode='00\:00\:00\:00':rate=$FPS:x=(w/2)-tw-30:y=h-54:fontsize=36:fontcolor=white$FONT,drawtext=text='frame %{frame_num}':x=(w/2)+30:y=h-54:fontsize=36:fontcolor=0xffd84d$FONT"
label() { echo "drawtext=text='$1':x=24:y=20:fontsize=30:fontcolor=white$FONT"; }
enc=(-c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -movflags +faststart)
if [ "$ours" = "-" ]; then
  ffmpeg -hide_banner -loglevel error -y -i "$ref" -filter_complex \
    "[0:v]fps=$FPS,scale=1920:940:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:66+(940-ih)/2:black,setsar=1,$(label REFERENCE),$bar[v]" \
    -map "[v]" -map 0:a? "${enc[@]}" "$out"
else
  D=$(node -p "Math.max($(dur "$ref"),$(dur "$ours")).toFixed(3)")
  panel="fps=$FPS,scale=954:940:force_original_aspect_ratio=decrease,pad=960:1080:(ow-iw)/2:66+(940-ih)/2:black,setsar=1,tpad=stop=-1:stop_mode=clone"
  ffmpeg -hide_banner -loglevel error -y -i "$ref" -i "$ours" -filter_complex \
    "[0:v]$panel,$(label REFERENCE)[a];[1:v]$panel,$(label OURS)[b];[a][b]hstack,$bar[v]" \
    -map "[v]" -map 1:a? -t "$D" "${enc[@]}" "$out"
fi
echo "saved $out ($FPS fps)"

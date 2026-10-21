# Put the kit's ffmpeg, ffprobe and yt-dlp first on PATH.
# Usage (from anywhere):  source <kit>/scripts/env.sh
KIT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)"
export KIT_ROOT
export PATH="$KIT_ROOT/bin:$KIT_ROOT/node_modules/.bin:$PATH"
export HYPERFRAMES_NO_TELEMETRY=1

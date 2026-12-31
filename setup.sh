#!/usr/bin/env bash
# One-time setup for the Reference Video Kit. Safe to re-run.
# Installs everything inside this folder (plus HyperFrames' Claude skills in ~/.claude/skills).
# Needs: macOS or Linux, Node 20+, Python 3.9+. No Homebrew, no admin password.
set -euo pipefail
cd "$(dirname "$0")"
say() { printf "\n\033[1m▸ %s\033[0m\n" "$1"; }

say "Checking Node"
node -e 'process.exit(+process.versions.node.split(".")[0] >= 20 ? 0 : 1)' \
  || { echo "Node 20+ is required. Install it from https://nodejs.org and re-run."; exit 1; }

say "Installing HyperFrames + ffmpeg (npm)"
npm install --no-fund --no-audit --loglevel=error

say "Linking ffmpeg / ffprobe into ./bin"
mkdir -p bin
if command -v ffmpeg >/dev/null && [ "$(command -v ffmpeg)" != "$PWD/bin/ffmpeg" ]; then
  ln -sf "$(command -v ffmpeg)" bin/ffmpeg
else
  ln -sf "$(node -p "require('ffmpeg-static')")" bin/ffmpeg
fi
if command -v ffprobe >/dev/null && [ "$(command -v ffprobe)" != "$PWD/bin/ffprobe" ]; then
  ln -sf "$(command -v ffprobe)" bin/ffprobe
else
  ln -sf "$(node -p "require('ffprobe-static').path")" bin/ffprobe
fi

say "Installing yt-dlp (downloads videos from X, LinkedIn, YouTube, Instagram)"
PY=""
for p in python3.13 python3.12 python3.11 python3.10 python3; do command -v "$p" >/dev/null && { PY="$p"; break; }; done
[ -n "$PY" ] || { echo "Python 3 is required."; exit 1; }
[ -d .venv ] || "$PY" -m venv .venv
.venv/bin/pip install -q --upgrade pip >/dev/null 2>&1 || true
.venv/bin/pip install -q --upgrade yt-dlp
ln -sf "$PWD/.venv/bin/yt-dlp" bin/yt-dlp

# shellcheck source=scripts/env.sh
source scripts/env.sh

say "Installing the headless browser HyperFrames renders with"
npx hyperframes browser ensure

say "Installing HyperFrames skills for Claude Code"
npx hyperframes skills update general-video product-launch-video >/dev/null

mkdir -p brands projects

say "Making the kit's commands available in every Claude Code session"
for skill in reference-video redraw-film frame-notes; do
  src="$PWD/.claude/skills/$skill/SKILL.md"; dest="$HOME/.claude/skills/$skill"
  mkdir -p "$dest"
  { echo "---"; grep -m1 '^name:' "$src"; grep -m1 '^description:' "$src"; grep -m1 '^argument-hint:' "$src"; echo "---"; echo
    echo "The kit is installed at \`$PWD\` (KIT=$PWD), whatever folder this session was opened in."
    echo "Read \`$src\` and follow it exactly, with KIT=$PWD."
    echo "All outputs go to \`$PWD/projects/\`. When you hand over a finished file, give its full path."
  } > "$dest/SKILL.md"
done

say "Health check"
npx hyperframes doctor 2>&1 | grep -E "✓|✗" | grep -v -E "Docker|whisper|Kokoro|MusicGen" || true

cat <<'EOF'

✅ Setup complete.

Next: open a NEW Claude Code session (any folder) and type

    /redraw-film <video link>        replicate it in code
    /reference-video <video link>    make our version of it
    /frame-notes                     fix it from frame-by-frame notes

Videos are saved in this folder's projects/ directory.
EOF

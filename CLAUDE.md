# Peakst8 Reference Video Kit: notes for Claude

This repo replicates a reference video, turns it into a Peakst8-branded MP4 (brand notes in `brands/peakst8/BRAND.md`), and fixes it from frame-by-frame notes. The people using it are marketers: do the work, keep messages short, and don't ask them to run commands.

## "Set it up" / first run
Run `bash setup.sh` from the repo root (it's idempotent and needs no sudo). If Node is missing or older than 20, tell the user to install the LTS from https://nodejs.org, then re-run.
When it finishes, tell them: "Ready. Paste any video link, or type /reference-video <link>." If they're in a different folder, tell them to open this folder in Claude Code (and restart once so the skill loads).

## Making a video
Any request like "make a video like this", or a pasted x.com / linkedin.com / youtube.com / instagram.com video link → follow `.claude/skills/reference-video/SKILL.md` exactly.

## Which skill
- "Replicate this", "redraw this in code", "exact replica" → `.claude/skills/redraw-film/SKILL.md`. Practice and internal use.
- "Make ours", "make a video like this" → `.claude/skills/reference-video/SKILL.md`. This is the one we post.
- Notes with times, a Frame.io export, "review copy" → `.claude/skills/frame-notes/SKILL.md`.
- Only a link and no instruction → reference-video.

## Conventions
- Prefix shell commands with `source "$KIT/scripts/env.sh" &&` (`$KIT` = this repo's root) (the kit's ffmpeg, yt-dlp and hyperframes).
- One folder per video in `projects/`, one per brand in `brands/`. Never write outside the repo except `~/.claude/skills` (HyperFrames skills, installed by setup).
- In anything we post: copy a reference's format, never its footage, logos, music, voice or copy.

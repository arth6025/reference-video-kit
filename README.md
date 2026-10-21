# Peakst8 Reference Video Kit

**For the Peakst8 team: paste a video you like and get the same format back as a Peakst8 video (MP4).**
All of it runs inside Claude Code. You don't need a video editor, a Studio app or a HeyGen account.

```
x.com / LinkedIn / YouTube / Instagram link ─▶ Claude breaks it into scenes ─▶ storyboard (you approve) ─▶ Peakst8 MP4
                                                 + Peakst8's look, fonts, logo and voice (already set up in brands/peakst8)
```

The Peakst8 brand is built in: logo, the **Spotlight** look (black + red, from peakst8.club) and the **App** look (blue, from the app),
Outfit type and real Peakst8 lines. See [`brands/peakst8/BRAND.md`](brands/peakst8/BRAND.md). You only bring the reference video.

Under the hood: [HyperFrames](https://github.com/heygen-com/hyperframes) (open source, Apache-2.0) renders HTML into video,
`yt-dlp` downloads the reference, and `ffmpeg` cuts it into frames Claude can read.
Everything installs inside this folder; nothing needs admin rights.

---

## 1. Set it up (once, ~3 minutes)

Open **Claude Code** (desktop app or terminal) and paste:

> Clone https://github.com/arth6025/reference-video-kit and set it up.

Claude clones the repo, runs `setup.sh`, and tells you when it's ready. Then **start a new Claude Code session**. After that,
`/reference-video` works from any folder, and finished videos are saved in `reference-video-kit/projects/`.

Requirements: a Mac (or Linux) with Node 20+ and Python 3. If Node is missing, Claude will tell you how to get it.

## 2. Make a video

In any Claude Code session:

```
/reference-video https://x.com/someone/status/123456
```

Or just say it in words:

> Make a video like this one for us: https://www.linkedin.com/posts/... It's for the Bengaluru festival registrations, 9:16 for Reels.

Claude will:
1. **Download** the reference video.
2. **Break it down** scene by scene: timing, layout, motion, type and transitions.
3. **Load the Peakst8 brand** from `brands/peakst8/`. The first time on a new machine, it re-downloads the logo and fonts from peakst8.club automatically.
4. **Show you a storyboard**, mapping each scene of theirs to a Peakst8 scene. Reply "go" or ask for changes.
5. **Build and render** the MP4, then give you a side-by-side with the reference.

The finished video goes to `projects/<name>/<name>.mp4`.

### Follow-ups you can ask for in plain English
- "Make a 9:16 version for Reels"
- "Cut it to 15 seconds"
- "Change the headline in scene 2 to …"
- "Add a voiceover"
- "Use the same storyboard but with https://x.com/… as the style"

## Good to know

| | |
|---|---|
| **What gets copied** | The *format*: pacing, structure, layout, motion style. **Not** their footage, logo, music, voice or words. Our video uses only our brand's assets and new copy. |
| **Links that won't download** | Private posts, or LinkedIn posts that need a login. Save or screen-record the video and drop the file into Claude instead. |
| **Speed** | Plan on **1–2 hours** per video, mostly hands-off. A 35 s test took ~2 h: ~50 min of breakdown and storyboarding, ~25 min of building, ~15 min of rendering. You only step in once, to approve the storyboard. The first video with speech also downloads a 640 MB speech model, once. |
| **Music** | No offline music library. Drop your own .mp3 into the chat, or sign in to HeyGen for its catalog. Otherwise the video ships silent. |
| **People in videos** | Use real, approved Peakst8 community photos or event footage only. Drop them in the chat (or in `brands/peakst8/assets/photos/`). No stock models or AI faces passed off as members. |
| **Brand notes** | `brands/peakst8/BRAND.md` is the single source of truth. Edit it (or ask Claude to) when the brand changes, and commit, so everyone gets the update. |
| **Editing by hand (optional)** | `npx hyperframes preview` opens a live timeline in the browser. You never need it, but it's there. |

## What's in the repo

```
.claude/skills/reference-video/SKILL.md   the playbook Claude follows (edit it to change house rules)
scripts/fetch-reference.sh                link → reference.mp4 (yt-dlp)
scripts/analyze-reference.mjs             reference.mp4 → scene cuts, frames, timed contact sheets, audio
scripts/brand-sheets.mjs                  captured site → screenshot sheet + logo candidates on light/dark
scripts/compare.sh                        reference vs ours, side by side across the whole video
scripts/env.sh                            puts the kit's ffmpeg / yt-dlp / hyperframes on PATH
setup.sh                                  one-time install
brands/peakst8/BRAND.md                   the Peakst8 brand: logo, looks, colours, fonts, voice, real lines
projects/                                 one folder per video (git-ignored)
```

## Share it with the team

Paste this into Slack or WhatsApp:

> 🎬 **Make Peakst8 videos from any video you like, straight from Claude Code.**
> 1. Open Claude Code and paste: *Clone https://github.com/arth6025/reference-video-kit and set it up.*
> 2. Start a new Claude Code session.
> 3. Paste any X / LinkedIn / YouTube / Instagram video link: `/reference-video https://x.com/…`
> 4. Approve the storyboard Claude shows you. The MP4 lands in `projects/`.
>
> Details: https://github.com/arth6025/reference-video-kit

House rules (default length, aspect ratio, tone, what never to do) live in `.claude/skills/reference-video/SKILL.md` and `brands/peakst8/BRAND.md`.
Change them in one place, push, and everyone's next video follows them.

## Troubleshooting

- **`/reference-video` doesn't appear**: start a new Claude Code session. If it's still missing, ask Claude to re-run `setup.sh` in the kit folder.
- **Anything else**: tell Claude what happened. It can run `npx hyperframes doctor` and fix things itself.

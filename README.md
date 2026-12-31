# Peakst8 Reference Video Kit

**Pick a video you love. Replicate it. Make it ours. Fix it frame by frame.**

You do all of it by talking to Claude Code. No video editor needed.

```
pick a video  →  1. replicate it in code  →  2. make the Peakst8 version  →  3. notes on exact frames  →  Claude fixes them  →  post
```

| Step | Type this | You get |
|---|---|---|
| 1. Replicate | `/redraw-film <link>` | The film on the left, the same film drawn in code on the right |
| 2. Make it ours | `/reference-video <link> about <topic>` | A Peakst8 MP4 with the same pacing, layout and motion |
| 3. Frame notes | `/frame-notes` and your notes | Every note checked against the reference at that exact frame, then fixed |

---

## Set it up (once, about 3 minutes)

You need **Claude Code** and **Node 20 or newer** ([nodejs.org](https://nodejs.org), pick LTS). Works on a Mac or Linux.

Paste this into Claude Code:

> Clone https://github.com/arth6025/reference-video-kit and set it up.

When it says **"Setup complete"**, open a **new** Claude Code session. The three commands now work from any folder.

**Already have the kit?** Say: *"Pull the latest reference-video-kit and run setup again."*

---

## 1. Replicate it

```
/redraw-film https://www.instagram.com/reel/…
```

Claude traces every drawing in the film and writes it back out as code. There are no picture files in the result. A 63-second film came out as
945 drawings and about 4.4 million shapes, in under two minutes on a recent Mac.

Why bother: you learn how the film is really built, shot by shot, before you make your own.

- Best on animation, illustration and bold graphics. Faces and fine texture turn into flat shapes.
- Small captions come out soft. Ask Claude to set them again as real text.
- **Replicas stay internal.** The film belongs to whoever made it. Step 2 is the one we post.

HyperFrames also has its own `/reverse-any-video` skill, which rebuilds a video as an editable project. It needs a HyperFrames Pro plan.

## 2. Make it ours

```
/reference-video https://x.com/HyperFrames_/status/2110739016249848211 about Festival 2027
```

1. **Claude watches it** and notes every scene: timing, layout, motion, type, transitions.
2. **You get a storyboard.** Reply **"go"**, or say what to change.
3. **The MP4 lands in `projects/`**, with a picture of the reference and ours side by side.

The Peakst8 colours, fonts, logo and voice are built in. For another brand, add its website: `… for https://ironman.com`.

After that, just ask: *"Make a 9:16 version." "Cut it to 15 seconds." "Swap the headline to …"*

## 3. Give notes on exact frames

"The logo feels late" is hard to fix. **"0:04.5, logo should land here"** is easy. There are four ways to give notes like that.

### A. Straight in Claude Code (fastest)

```
/frame-notes
0:04.5 logo should land here, like the reference
frame 210 wrong red, use the brand red
0:06-0:08 too slow, match the reference
```

### B. Frame.io (best when several people review)

1. Ask Claude for *"a review copy for Frame.io"*. You get one video with the reference and ours side by side, and the time and frame number printed underneath.
2. Upload it to [Frame.io](https://frame.io). Pause on a frame and type your note. You can also draw on the frame, or drag the brackets to cover a stretch of time.
3. Send reviewers a share link. They can open it without a Frame.io account.
4. When the notes are in: **Comments tab → three-dot menu → export** as CSV or plain text.
5. Drop that file into Claude Code and say *"fix these notes"*.

Drawings don't come through in the export. If a drawing matters, use **Print Comments → save as PDF** and drop that in too.
The free Frame.io plan covers 2 members, 2 projects and 2 GB. Check that your plan includes comment export.

### C. Our own review page (like Frame.io, no extra account)

If a video has been shared as a peakst8 review page: pause, type or draw on the frame, then press **Copy my notes**.
Paste the whole message into Claude Code and say *"fix these notes"*. The exact frames and the drawings come through.

### D. HyperFrames Studio (point at the thing itself)

For videos made in step 2. Open the project's `video` folder in the [HyperFrames Studio app](https://hyperframes.heygen.com/studio-app/existing-project) (needs a HeyGen sign-in).

- Press **C** and click to pin a comment to a spot and a moment.
- Press **D** to circle something.
- Your notes collect under **Pending video edits**. Send them to Claude together.

### What Claude does with the notes

For each one it makes a picture of **the reference and ours at that exact frame**, plus just before and just after. It fixes the video, then makes the pictures again
with the new version added, so you can see each note was really dealt with.

---

## Which should I use?

| I want to… | Use |
|---|---|
| Learn how a film is made | `/redraw-film` |
| Make something we can post | `/reference-video` |
| Fix small things myself, quickly | Notes in Claude Code, or HyperFrames Studio |
| Get notes from Marketing, a partner or an editor | Frame.io |
| Review footage from a shoot | Frame.io |

## Good to know

| | |
|---|---|
| **What we copy in step 2** | The format: pacing, layout, motion, structure. Never their footage, logo, music, voice or words. |
| **Links that won't download** | LinkedIn and private or login-only posts often refuse. Save or screen-record the video and drop the file into the chat. |
| **How long it takes** | Replica: a few minutes. Our version: 1 to 2 hours for a 30–60 second video, mostly rendering in the background. |
| **Music** | Your own track (drop in an `.mp3`), a HeyGen login for generated music, or silent. |
| **People on camera** | Give Claude your own clips or photos. It won't reuse the people in the reference. |
| **Brand notes** | Saved in `brands/<brand>/BRAND.md`. Fix anything Claude got wrong once, and every later video uses it. |

## What's in the repo

```
.claude/skills/redraw-film/      step 1, the replica
.claude/skills/reference-video/  step 2, our version
.claude/skills/frame-notes/      step 3, the notes
brands/peakst8/BRAND.md          Peakst8 colours, fonts, logo, voice
scripts/redraw.mjs               film → code
scripts/review-copy.sh           the side-by-side copy for Frame.io
scripts/frame-notes.mjs          notes → pictures at the exact frame
scripts/                         download, scene breakdown, comparison
projects/                        your videos (stays on your machine, not in git)
```

## Troubleshooting

- **A command isn't found:** run setup, then restart Claude Code.
- **"Node 20+ is required":** install the LTS from [nodejs.org](https://nodejs.org) and run setup again.
- **"DOWNLOAD_FAILED":** the post is private or login-only. Save the video and drop the file in.
- **"NO_TIMES_FOUND":** the notes have no times. Add one to each line, like `0:04.5`.
- Anything else: tell Claude what happened. It can read the kit and fix most things itself.

Built on [HyperFrames](https://github.com/heygen-com/hyperframes) (Apache-2.0), [yt-dlp](https://github.com/yt-dlp/yt-dlp) and [ffmpeg](https://ffmpeg.org).

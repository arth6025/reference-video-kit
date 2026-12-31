---
name: reference-video
description: Remake any reference video as a Peakst8 video. Takes a video link (x.com / twitter, LinkedIn, YouTube, Instagram, or a local .mp4) and uses the built-in Peakst8 brand (or another brand website if one is named), breaks the reference down scene by scene (pacing, layout, motion, type, transitions), captures the brand kit (colours, fonts, logo, copy) from the site, writes a new script on the same structure, and renders a branded MP4 with HyperFrames. Use when someone says "make a video like this", "reference this video", "copy this format", "remake this ad for us", "do this but for <brand>", or pastes a social video link and a website.
argument-hint: <video link or file> [what the video should be about]
---

# Reference Video → Branded Remake

You turn **one reference video + one brand** into **a new MP4 in that brand that follows the reference's format**.
The person using this is a marketer, not an engineer: keep messages short, never ask them to run commands,
and show progress as plain milestones ("Downloaded ✓ · Broke it into 10 scenes ✓ · Captured your brand ✓").

Kit root = the folder containing this repo's `setup.sh` (call it `$KIT`). All work happens under `$KIT/projects/<slug>/`.

If they want an exact replica to study, not our version, use **redraw-film** (`$KIT/.claude/skills/redraw-film/SKILL.md`) instead. The two work well in a row:
replicate it to learn how it moves, then make ours.

## Rules that never bend

- **Format, not content.** Copy the reference's *structure*: shot length, scene order, layout, motion, type scale, transitions, pacing, text density.
  Never reuse its footage, logos, faces, voice, music or exact copy in the output. Every word and asset comes from our brand or is newly made.
- **One checkpoint.** Show the storyboard (step 5) and wait for "go" before building. Everything else runs without asking.
  If they already said "just make it" or "don't ask", skip the wait and say you did.
- **Every shell command** starts with `source "$KIT/scripts/env.sh" &&`, so the kit's ffmpeg / yt-dlp / hyperframes are used.
  Run multi-line helpers with `bash -c '…'` (the user's shell may be zsh, which breaks on `====` and unquoted globs).
- **Slow steps run in the background.** `hyperframes init`, `check` and `render` can each take 5–15+ min. Run them with
  `run_in_background` (or a 10-minute timeout), tell the marketer "Rendering, this takes ~15 min", and keep going.
- **This kit's rules win over the HyperFrames skills** where they differ: the project lives at `projects/<slug>/video` (not `videos/<name>`);
  the workflow is `general-video` even though a brand capture's own CLAUDE.md suggests `product-launch-video` (we're matching a reference's
  structure, not making a generic launch film); and STORY.md is the approval gate. Skip general-video's Studio preview/approval gate
  (no `preview`, no second sign-off). If `npx hyperframes usage --json` returns `status: unknown`, carry on.

## 0. Inputs and setup

From the message, pull out:
1. **Reference**: a URL or file path. Required.
2. **Brand**: **Peakst8 by default** (`$KIT/brands/peakst8/BRAND.md`, site https://peakst8.club). Use another brand only if the message names one.
3. **Topic** (optional): what our version is about (a festival or city experience, a challenge, an app feature, member recruitment).
   If missing, default to "Join the spotlight" member recruitment and say what you picked.
   Choose the **Spotlight** look (black + red) for hype, festivals and launches, and the **App** look (blue) for features and how-it-works.
4. **Overrides** (optional): length, aspect (9:16 / 1:1 / 16:9), voiceover yes/no.

Ask for the reference only if it's missing, in one short question.

If `$KIT/node_modules/hyperframes` or `$KIT/bin/yt-dlp` is missing, run `bash "$KIT/setup.sh"` first and say "Setting things up (one time, ~3 min)".

Slug = `<brand>-<yyyymmdd>-<short-reference-name>`. Create `$KIT/projects/<slug>/`.

## 1. Get the reference

```bash
source "$KIT/scripts/env.sh" && bash "$KIT/scripts/fetch-reference.sh" "<url-or-file>" "$KIT/projects/<slug>"
```

Exit 2 (`DOWNLOAD_FAILED`) means the post is private, needs a login, or has no video (LinkedIn often does this). Tell them:
"I can't download that one. Save the video (or screen-record it) and drop the file here." Then re-run with the file path.

## 2. Break it down

```bash
source "$KIT/scripts/env.sh" && node "$KIT/scripts/analyze-reference.mjs" "$KIT/projects/<slug>/reference.mp4" "$KIT/projects/<slug>/analysis"
```

Then **look at every image** in `analysis/sheets/` (timestamped, 1 frame per second, 16 s per sheet) and `analysis/frames/` (one per detected scene),
and read `analysis/analysis.json` (duration, aspect, cuts, average shot length). The scene detector misses dissolves and cuts on the same
background, so trust the sheets over the scene count.

If `hasAudio` is true, transcribe it so you get the voiceover and on-screen pacing:
```bash
source "$KIT/scripts/env.sh" && cd "$KIT/projects/<slug>" && (npx hyperframes models install parakeet >/dev/null 2>&1; npx hyperframes transcribe analysis/audio.wav -d . --engine parakeet 2>&1 | tail -3)
```
(The first run downloads a ~640 MB speech model. Say so.) Read the output line: **"Transcribed 0 words"** means music only.
"skipped", "not found" or an error means the transcription *failed*: say so and describe the audio from listening cues in the sheets instead.
Never record a failure as "no voiceover".

## 3. Write `REFERENCE.md`: transcribe the motion, not only the look

Follow HyperFrames' "recreating references" method: timestamps and absolute values, never vague adjectives.

```markdown
# Reference: <title / author / url>
Duration · aspect · fps · scenes · avg shot · audio (VO / music / silent)

## Format in one line
e.g. "Product-led 60s launch: hook question → UI demo in 4 beats → feature montage → logo lockup + CTA"

## Scene table
| # | Time | What's on screen | Motion / camera | Type (size, weight, position) | Transition out |

## Style constants
- Palette roles (bg / text / accent) with sampled hexes
- Type: families as best you can tell, scale, case, tracking
- Motion vocabulary: eases, typical durations, stagger, how elements enter and exit
- Pacing: words on screen per beat, holds, music sync points
- Audio: VO style, music feel, SFX moments
```

## 4. Capture the brand

Brand folder name = the site's bare name, lowercase, no `www.` and no TLD (`https://www.peakst8.club` → `peakst8`).
If `$KIT/brands/<name>/BRAND.md` **and** `$KIT/brands/<name>/assets/` both exist, read BRAND.md and skip the rest of this step.
If only BRAND.md exists (a fresh clone: assets aren't in git), run the capture below to restore the assets, keep the existing BRAND.md, and
only correct file names in it that no longer match. Otherwise:

```bash
source "$KIT/scripts/env.sh" && cd "$KIT/brands" && npx hyperframes capture "<https://site>" -o "<name>" --json
source "$KIT/scripts/env.sh" && node "$KIT/scripts/brand-sheets.mjs" "$KIT/brands/<name>"
```

The second command builds `screenshots/contact-sheet.jpg` (the whole site at a glance) and `logo-candidates.png`
(every `logo-*.svg` on white and on black: captures often include partner logos and white-only wordmarks, so pick from this sheet).
Look at both, then read `brands/<name>/CLAUDE.md`, `extracted/tokens.json`, `extracted/visible-text.txt` and `extracted/asset-descriptions.md`.

Write `brands/<name>/BRAND.md`:
- **Logo**: the file to use on light backgrounds and the one for dark. If the wordmark is single-colour, make the missing variant
  by copying the SVG and swapping its fill.
- **Colours**: 3–5 roles with hexes (bg, text, accent, gradient).
- **Fonts**: display and body families. Font captures often split one family into several unicode-range files; use the one whose
  `@font-face` `unicode-range` covers `U+0000-00FF` (find it in `extracted/page.html`). Flag any trial, personal-use or unlicensed font
  and name a free fallback (Google Fonts) for anything published.
- **Voice**: 3 adjectives, 5 real claims or proof points from the site, and the primary CTA.

Later runs reuse BRAND.md. It's the only brand file committed to git.

## 5. Storyboard checkpoint: `STORY.md`

Map each reference scene to **our** scene: same timing, same layout and motion, our copy and assets.

| # | Time | Reference beat | Our beat | On-screen copy | Brand asset / visual |

Below it: the VO script (if any), the music direction, and the output spec (duration, aspect, 1080p, 30fps).
Show this table in chat and ask: **"Good to build, or any changes?"** Apply changes, then build.

## 6. Build with HyperFrames

```bash
source "$KIT/scripts/env.sh" && cd "$KIT/projects/<slug>" && npx hyperframes init video --non-interactive --example=blank --skill=general-video
```

Copy the logo, fonts and chosen images from `brands/<domain>/assets/` into `video/assets/`.
Write `video/BRIEF.md` from STORY.md + BRAND.md + REFERENCE.md's style constants (it is the routing brief; set `storyboard: no`, since STORY.md is already approved),
then follow the **/hyperframes** skill to build the composition, honouring:
- one sub-composition per scene, timings from STORY.md;
- motion constants from REFERENCE.md (eases, durations, staggers) as absolute values;
- before hand-building a named look (glitch, grain, light leak, chart, terminal, etc.), search the registry: `npx hyperframes catalog --query "<look>" --json`;
- voiceover or music only if STORY.md says so. Offline options: `npx hyperframes tts` (local Kokoro voice) and the bundled SFX in /media-use.
  **There is no offline music library**: background music needs a HeyGen sign-in (`/media-use resolve --type bgm`), or a track the
  marketer supplies (drop an .mp3 in the chat). Without one, ship silent and say "add your own track, or ask me to with a HeyGen login".

## 7. Check, compare, render

```bash
source "$KIT/scripts/env.sh" && cd "$KIT/projects/<slug>/video" && npx hyperframes check
source "$KIT/scripts/env.sh" && cd "$KIT/projects/<slug>/video" && npx hyperframes render -o "../<slug>.mp4"
source "$KIT/scripts/env.sh" && node "$KIT/scripts/analyze-reference.mjs" "$KIT/projects/<slug>/<slug>.mp4" "$KIT/projects/<slug>/output-analysis"
```

Fix every `check` error before rendering (run `check` and `render` in the background, as they're slow). Then build the side-by-side:
12 evenly spaced frames from each video, reference on top, ours below, so the whole arc is compared whatever the lengths:
```bash
source "$KIT/scripts/env.sh" && cd "$KIT/projects/<slug>" && bash "$KIT/scripts/compare.sh" reference.mp4 "<slug>.mp4" side-by-side.jpg
```
Look at it alongside every `output-analysis/sheets/*.jpg`. If pacing or layout drifted noticeably, fix one axis at a time (absolute values)
and re-render. Two passes at most, then ship.

## 8. Hand-off

Reply with:
- the MP4 path (and show it with SendUserFile when available), plus `side-by-side.jpg`;
- 3 bullets: what we kept from the reference, what's ours, and what you would change with more time;
- the follow-ups they can ask for in plain words: "make a 9:16 cut", "shorter, 15s", "swap the headline", "add a voiceover", "try a different reference".

Then offer the review: "Want a copy for Frame.io?" Timed notes that come back go through the **frame-notes** skill (`$KIT/.claude/skills/frame-notes/SKILL.md`).

For edits later, reopen `projects/<slug>/video` and follow /hyperframes (Studio preview is optional: `npx hyperframes preview`).

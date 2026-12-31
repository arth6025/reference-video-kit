---
name: redraw-film
description: Replicate a film or clip exactly by redrawing it in code, with the film on the left and the code on the right. Takes a video link or file. Use when someone says "replicate this video", "redraw this film in code", "film vs code", "exact replica", or wants to study how a film is built. For a Peakst8 version of a video's format, use reference-video.
argument-hint: <video link or file> [which seconds]
---

# Redraw a film in code

`scripts/redraw.mjs` traces every drawing into flat colour shapes and writes them out as canvas code. The result has no picture files.
Kit root = the folder with `setup.sh` (`$KIT`). Work in `$KIT/projects/<slug>/`, slug = `redraw-<yyyymmdd>-<short-name>`.
Prefix every command with `source "$KIT/scripts/env.sh" &&`. The person using this is a marketer: run the commands yourself.

**The replica is for practice and internal use.** It is still someone else's film. Say so once at hand-off. To make something we can post,
continue with **reference-video**, which keeps the format and swaps in our story, brand, music and people.

1. **Get it:** `bash "$KIT/scripts/fetch-reference.sh" "<url-or-file>" "$KIT/projects/<slug>"`. On `DOWNLOAD_FAILED`, ask them to save the video and drop the file in.
2. **Look first:** `node "$KIT/scripts/analyze-reference.mjs" reference.mp4 analysis` and open every sheet. If the picture sits inside a frame or has bars,
   note the picture's box as `w:h:x:y` for `--crop`.
3. **Test three seconds:** `node "$KIT/scripts/redraw.mjs" reference.mp4 test --from 8 --to 11 [--crop w:h:x:y]`. Open a frame of `test/side-by-side.mp4`.
   Too rough → `--detail 2`. Choppy → `--fps 24` or `--fps 30` (more drawings, more code). Too heavy → `--colors 120`.
4. **Whole film:** the same command into `redraw/` without `--from` and `--to`, in the background. A 63-second film takes one to two minutes on a recent Mac
   and writes about 450 MB of code. Do clips over two minutes in parts.
5. **Fix what tracing can't do.** Small text and burnt-in captions come out soft: read the words and their times off the film and set them as real type on top.
   Faces and fine texture turn into flat shapes; that is the look, not a fault.
6. **Check it** against the film: `bash "$KIT/scripts/compare.sh" reference.mp4 redraw/replica.mp4 side-by-side.jpg`.
7. **Hand over** `redraw/side-by-side.mp4` and `redraw/index.html` (plays in a browser), with the printed count of drawings and shapes.
   Offer the next step: "Want our version of this?" → reference-video. Notes on it → frame-notes.

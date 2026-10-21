#!/usr/bin/env node
// Break a reference video into things Claude can read: metadata, scene cuts,
// one still per scene, timed contact sheets and a mono audio track.
//
//   node scripts/analyze-reference.mjs <video.mp4> <out-dir>
//
// Writes <out-dir>/analysis.json, frames/*.jpg, sheets/*.jpg, audio.wav.
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const [, , input, outArg] = process.argv;
if (!input || !outArg || !existsSync(input)) {
  console.error("usage: node scripts/analyze-reference.mjs <video> <out-dir>");
  process.exit(1);
}
const out = resolve(outArg);
for (const d of ["frames", "sheets"]) {
  rmSync(join(out, d), { recursive: true, force: true });
  mkdirSync(join(out, d), { recursive: true });
}

const ff = (args) => spawnSync("ffmpeg", ["-hide_banner", "-y", ...args], { encoding: "utf8" });

// 1. Metadata
const probe = JSON.parse(
  execFileSync("ffprobe", ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", input], {
    encoding: "utf8",
  }),
);
const v = probe.streams.find((s) => s.codec_type === "video");
const hasAudio = probe.streams.some((s) => s.codec_type === "audio");
const duration = Number(probe.format.duration);
const [num, den] = (v.avg_frame_rate || "30/1").split("/").map(Number);
const meta = {
  duration: +duration.toFixed(2),
  width: v.width,
  height: v.height,
  fps: +(num / (den || 1)).toFixed(2),
  aspect: v.width > v.height ? "landscape" : v.width < v.height ? "portrait" : "square",
  hasAudio,
};

// 2. Scene cuts (ffmpeg scene-change score)
const det = ff(["-i", input, "-vf", "select='gt(scene,0.3)',showinfo", "-an", "-f", "null", "-"]);
const cuts = [...det.stderr.matchAll(/pts_time:([\d.]+)/g)].map((m) => +(+m[1]).toFixed(2));
const bounds = [0, ...cuts.filter((t) => t > 0.3 && t < duration - 0.3), duration];
const scenes = [];
for (let i = 0; i < bounds.length - 1; i++) {
  const start = bounds[i], end = bounds[i + 1];
  if (end - start < 0.15) continue;
  scenes.push({ index: scenes.length + 1, start: +start.toFixed(2), end: +end.toFixed(2), length: +(end - start).toFixed(2) });
}

// 3. One still per scene (midpoint), 640px wide
for (const s of scenes) {
  const t = (s.start + s.end) / 2;
  const file = `scene-${String(s.index).padStart(2, "0")}.jpg`;
  ff(["-ss", String(t), "-i", input, "-frames:v", "1", "-vf", "scale=640:-2", "-q:v", "3", join(out, "frames", file)]);
  s.frame = `frames/${file}`;
}

// 4. Timed contact sheets: 1 sample/sec, 4x4 per sheet (16 s each),
//    each tile stamped with its timestamp so motion can be read frame to frame.
const rate = 1;
ff([
  "-i", input,
  "-vf",
  `fps=${rate},scale=360:-2,drawtext=text='%{pts\\:hms}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.6,tile=4x4:padding=4:color=black`,
  "-q:v", "4",
  join(out, "sheets", "sheet-%02d.jpg"),
]);
const sheets = readdirSync(join(out, "sheets")).sort().map((f) => `sheets/${f}`);

// 5. Audio for transcription
if (hasAudio) ff(["-i", input, "-vn", "-ac", "1", "-ar", "16000", join(out, "audio.wav")]);

const analysis = {
  source: relative(out, resolve(input)),
  ...meta,
  sampleRate: `${rate} frame(s)/sec, 16 per sheet`,
  cutsPerMinute: +((scenes.length / duration) * 60).toFixed(1),
  averageShot: +(duration / scenes.length).toFixed(2),
  scenes,
  sheets,
  audio: hasAudio ? "audio.wav" : null,
};
writeFileSync(join(out, "analysis.json"), JSON.stringify(analysis, null, 2));
console.log(
  `${meta.duration}s ${meta.width}x${meta.height} ${meta.aspect}, ${scenes.length} scenes, ${sheets.length} contact sheet(s) -> ${out}`,
);

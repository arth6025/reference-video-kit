#!/usr/bin/env node
// Make a captured brand easy to read: a contact sheet of the page screenshots,
// and every logo-*.svg rendered on light and dark so the real logo is obvious.
//   node scripts/brand-sheets.mjs <brands/name>
// Writes <brand>/screenshots/contact-sheet.jpg and <brand>/logo-candidates.png.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const dir = resolve(process.argv[2] || "");
if (!existsSync(join(dir, "screenshots"))) {
  console.error("usage: node scripts/brand-sheets.mjs <brands/name>");
  process.exit(1);
}

// 1. Screenshot contact sheet (4 columns)
const shots = readdirSync(join(dir, "screenshots")).filter((f) => /^scroll-.*\.png$/.test(f)).sort();
if (shots.length) {
  execFileSync("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y",
    "-pattern_type", "glob", "-i", join(dir, "screenshots", "scroll-*.png"),
    "-vf", `scale=480:-2,tile=4x${Math.ceil(shots.length / 4)}:padding=6:color=white`,
    "-frames:v", "1", join(dir, "screenshots", "contact-sheet.jpg"),
  ]);
  console.log(`contact sheet: ${shots.length} screenshots`);
}

// 2. Logo candidates on light + dark (uses sharp, which hyperframes already ships)
const assets = join(dir, "assets");
const logos = existsSync(assets) ? readdirSync(assets).filter((f) => /^logo.*\.svg$/i.test(f) || /favicon\.svg$/i.test(f)) : [];
if (logos.length) {
  const require = createRequire(join(resolve(import.meta.dirname, ".."), "node_modules", "hyperframes", "package.json"));
  let sharp;
  try { sharp = require("sharp"); } catch { console.log("sharp not available; skipping logo sheet"); process.exit(0); }
  const W = 360, H = 140, label = 22;
  const tiles = [];
  for (const [i, f] of logos.entries()) {
    const png = await sharp(join(assets, f), { density: 300 }).resize(W - 40, H - 40, { fit: "inside" }).png().toBuffer();
    for (const [j, bg] of ["#ffffff", "#111111"].entries()) {
      const tile = await sharp({ create: { width: W, height: H + label, channels: 3, background: bg } })
        .composite([
          { input: png, gravity: "center" },
          { input: Buffer.from(`<svg width="${W}" height="${label}"><text x="6" y="16" font-size="13" font-family="sans-serif" fill="${j ? "#fff" : "#000"}">${f}</text></svg>`), top: H, left: 0 },
        ]).png().toBuffer();
      tiles.push({ input: tile, left: j * W, top: i * (H + label) });
    }
  }
  await sharp({ create: { width: W * 2, height: logos.length * (H + label), channels: 3, background: "#888" } })
    .composite(tiles).png().toFile(join(dir, "logo-candidates.png"));
  console.log(`logo sheet: ${logos.length} candidates`);
}

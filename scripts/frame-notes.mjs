// Turn review notes into pictures Claude can compare: for every note, the reference and our video at exactly that frame.
//   node scripts/frame-notes.mjs <notes.csv|notes.txt> --ref reference.mp4 --ours ours.mp4 --out <dir> [--after v2.mp4] [--fps 30]
// Reads a Frame.io CSV or text export, or plain lines such as:
//   0:04.5 logo should land here          00:00:12:08 hold two frames longer
//   frame 135 wrong red                   0:06-0:08 too slow, match the reference
// Also reads the message copied from our review page ("Copy my notes"), drawings included.
// Four-part times are HH:MM:SS:FF. Writes <dir>/note-01.jpg …, notes.md (a checklist) and notes.json.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const argv = process.argv.slice(2), opt = {}, rest = [];
for (let i = 0; i < argv.length; i++) argv[i].startsWith("--") ? (opt[argv[i].slice(2)] = argv[++i]) : rest.push(argv[i]);
const file = rest[0], out = opt.out;
if (!file || !out || !(opt.ref || opt.ours)) { console.error("usage: frame-notes.mjs <notes.csv|txt> --ref r.mp4 --ours o.mp4 --out dir [--after v2.mp4] [--fps 30]"); process.exit(1); }

const probe = f => {
  const j = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate:format=duration", "-of", "json", f]));
  const [a, b] = j.streams[0].r_frame_rate.split("/").map(Number);
  return { w: j.streams[0].width, h: j.streams[0].height, fps: a / (b || 1), dur: +j.format.duration };
};
const vids = [["REFERENCE", opt.ref], ["OURS", opt.ours], ["AFTER", opt.after]].filter(v => v[1]).map(([name, path]) => ({ name, path, ...probe(path) }));
const FPS = +(opt.fps || (vids.find(v => v.name === "OURS") || vids[0]).fps);

// ---- times ----
const TC = String.raw`(?:\d{1,2}[:;]){1,3}\d{1,2}(?:[.,]\d{1,3})?`, FR = String.raw`(?:frame|f)\s*#?\s*\d+`;
const secs = s => {
  s = s.trim(); let m;
  if ((m = s.match(/^(?:frame|f)\s*#?\s*(\d+)$/i))) return +m[1] / FPS;
  if (!new RegExp(`^${TC}$`).test(s)) return null;
  const p = s.replace(",", ".").split(/[:;]/).map(Number);
  if (p.length === 4) return p[0] * 3600 + p[1] * 60 + p[2] + p[3] / FPS;
  return p.reduce((t, v) => t * 60 + v, 0);
};

// ---- reading the notes ----
const parseCSV = s => {
  const rows = []; let row = [], c = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(c); c = ""; }
    else if (ch === "\n") { row.push(c.replace(/\r$/, "")); rows.push(row); row = []; c = ""; }
    else c += ch;
  }
  if (c || row.length) { row.push(c); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
};
const raw = readFileSync(file, "utf8").replace(/^\uFEFF/, "");
const notes = [], skipped = [], clamp = v => Math.min(1, Math.max(0, +v || 0));
// The review page's own times read minutes:seconds.FRAMES (0:15.15 is 15 seconds and 15 frames), always at 30 fps.
// The coded block at the end of its message holds the exact frames and the drawings, so use that when it is there.
const blocks = [...raw.matchAll(/REEL:([A-Za-z0-9+/=.\s]+?):END/g)], page = blocks.length > 0 || /^Reel notes from /m.test(raw), PAGE_FPS = 30;
if (page && !blocks.length) {
  for (const m of raw.matchAll(/^\s*\d+\.\s*\[(\d+):(\d\d)\.(\d\d)(?:\s*[-–—]\s*(\d+):(\d\d)\.(\d\d))?\]\s*(.*)$/gm)) {
    const t = (a, b, c) => +a * 60 + +b + +c / PAGE_FPS;
    notes.push({ a: t(m[1], m[2], m[3]), b: m[4] ? t(m[4], m[5], m[6]) : null, text: m[7].trim(), who: "" });
  }
} else if (page) {
  for (const b of blocks) for (const part of b[1].replace(/\s/g, "").split(".")) {
    let d; try { d = JSON.parse(Buffer.from(part, "base64").toString("utf8")); } catch { console.error("PART_OF_MESSAGE_MISSING: ask for the whole message to be copied again."); process.exit(2); }
    let draw = d.draw; try { if (typeof draw === "string") draw = JSON.parse(draw); } catch { draw = []; }
    draw = (Array.isArray(draw) ? draw : []).filter(Array.isArray).slice(0, 60).map(l => l.slice(0, 600).map(q => [clamp(q?.[0]), clamp(q?.[1])])).filter(l => l.length);
    notes.push({ a: Math.max(0, Math.round(+d.from || 0)) / PAGE_FPS, b: d.to ? Math.round(+d.to || 0) / PAGE_FPS : null, text: String(d.text || "").trim(), who: String(d.by || ""), cut: d.cut === "16x9" ? "16x9" : "9x16", both: d.both !== false, draw });
  }
} else if (/\.csv$/i.test(file)) {
  const rows = parseCSV(raw), head = rows[0].map(h => h.trim().toLowerCase());
  const col = (...res) => { for (const re of res) { const i = head.findIndex(h => re.test(h)); if (i >= 0) return i; } return -1; };
  const cText = col(/^(comment|comments|text|note|notes|message|body)$/, /^comment (text|body)$/, /description/);
  const cIn = col(/^(timecode|time ?code) ?(in|start)?$/, /timecode.*(in|start)/, /^(in|start)$/, /timecode/);
  const cOut = col(/timecode.*(out|end)/, /^(out|end)$/), cFrame = col(/^frame( number| in)?$/), cWho = col(/commenter|author|^name$|^user/);
  const named = cText >= 0 || cIn >= 0 || cFrame >= 0;
  for (const r of named ? rows.slice(1) : rows) {
    let a = cIn >= 0 ? secs(r[cIn] || "") : null;
    if (a === null && cFrame >= 0 && /^\d+$/.test((r[cFrame] || "").trim())) a = +r[cFrame] / FPS;
    if (a === null) { const c = r.find(x => secs(x) !== null); if (c) a = secs(c); }
    const text = (cText >= 0 ? r[cText] : r.filter(x => secs(x) === null).sort((x, y) => y.length - x.length)[0] || "").trim();
    a === null ? text && skipped.push(text) : notes.push({ a, b: cOut >= 0 ? secs(r[cOut] || "") : null, text, who: cWho >= 0 ? r[cWho] : "" });
  }
} else {
  const re = new RegExp(`^[\\s\\-*•\\d.)\\[\\]]*?(?<![\\d:])(${TC}|${FR})(?:\\s*(?:-|–|—|to)\\s*(${TC}|${FR}))?[\\s\\])|,:–—-]*(.*)$`, "i");
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = line.match(re), a = m && secs(m[1]);
    if (m && a !== null) notes.push({ a, b: m[2] ? secs(m[2]) : null, text: m[3].trim(), who: "" });
    else if (notes.length && !notes.at(-1).text) notes.at(-1).text = line.trim();   // time on one line, words on the next
    else skipped.push(line.trim());
  }
}
if (!notes.length) { console.error("NO_TIMES_FOUND: no timecodes or frame numbers in this file."); process.exit(2); }
notes.sort((x, y) => x.a - y.a);

// ---- pictures ----
mkdirSync(out, { recursive: true });
const font = ["/System/Library/Fonts/Menlo.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"].find(existsSync);
const base = vids.find(v => v.name === "OURS") || vids[0], bw = base.h > base.w ? 420 : 720, bh = 2 * Math.round(bw * base.h / base.w / 2);
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`;
const step = 3 / FPS, json = [];
let md = `# Frame notes\n\nEach picture shows the same moment in every video. Columns: three frames before, the frame, three frames after (for a range: start, middle, end).\n\n`;
for (const [i, n] of notes.entries()) {
  const id = String(i + 1).padStart(2, "0"), range = n.b !== null && n.b > n.a;
  const times = range ? [n.a, (n.a + n.b) / 2, n.b] : [n.a - step, n.a, n.a + step];
  const inputs = [], parts = [];
  let k = 0; const late = [];
  for (const v of vids) {
    if (n.a > v.dur) late.push(v.name);
    for (const t of times) {
      const T = Math.max(0, Math.min(t, v.dur - 1.5 / v.fps)), f = Math.round(T * FPS);
      inputs.push("-ss", Math.max(0, T - .25 / v.fps).toFixed(4), "-i", v.path);
      parts.push(`[${k}:v]scale=${bw}:${bh}:force_original_aspect_ratio=decrease,pad=${bw}:${bh}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,drawtext=text='${v.name} f${f}':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=5${font ? `:fontfile=${font}` : ""}[c${k}]`);
      k++;
    }
  }
  const rows = vids.map((_, r) => `[c${r * 3}][c${r * 3 + 1}][c${r * 3 + 2}]hstack=3[r${r}]`);
  const stack = vids.length > 1 ? `${vids.map((_, r) => `[r${r}]`).join("")}vstack=${vids.length}[o]` : `[r0]null[o]`;
  execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...inputs, "-filter_complex", [...parts, ...rows, stack].join(";"), "-map", "[o]", "-frames:v", "1", "-q:v", "3", join(out, `note-${id}.jpg`)]);
  // the reviewer's drawing goes on our frame, if it was made on this format
  let drawn = "";
  if (n.draw?.length) {
    const row = vids.findIndex(v => v.name === "OURS");
    if (row < 0 || (n.cut === "16x9") !== (base.w > base.h)) drawn = `\n- Has a drawing, made on the ${n.cut} version. Open that version to see it.`;
    else {
      const ox = range ? 0 : bw, oy = row * bh, w = bw * 3, h = bh * vids.length;
      const line = l => l.map(([x, y], j) => `${j ? "L" : "M"}${(ox + x * bw).toFixed(1)} ${(oy + y * bh).toFixed(1)}`).join("") + (l.length === 1 ? "h.1" : "");
      const paths = [["#000", 9], ["#f4b63f", 5]].map(([c, sw]) => `<g fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${n.draw.map(l => `<path d="${line(l)}"/>`).join("")}</g>`).join("");
      const pic = join(out, `note-${id}.jpg`), { default: sharp } = await import("sharp");
      writeFileSync(pic, await sharp(readFileSync(pic)).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${paths}</svg>`) }]).jpeg({ quality: 88 }).toBuffer());
      drawn = "\n- The reviewer's drawing is on our frame, in yellow.";
    }
  }
  const when = range ? `${fmt(n.a)} to ${fmt(n.b)} (frames ${Math.round(n.a * FPS)} to ${Math.round(n.b * FPS)})` : `${fmt(n.a)} (frame ${Math.round(n.a * FPS)})`;
  md += `## ${i + 1}. ${when}\n\n- [ ] ${n.text || "(no words: look at the frame)"}${n.who ? ` (${n.who})` : ""}\n- Picture: note-${id}.jpg${drawn}${n.cut && !n.both ? `\n- Only for the ${n.cut} version.` : ""}${late.length ? `\n- This moment is after the end of: ${late.join(", ")}. Its last frame is shown.` : ""}\n- What changed: \n\n`;
  json.push({ n: i + 1, start: +n.a.toFixed(3), end: n.b, frame: Math.round(n.a * FPS), text: n.text, who: n.who, picture: `note-${id}.jpg`, cut: n.cut, both: n.both, draw: n.draw });
}
if (skipped.length) md += `## No time given\n\n${skipped.map(s => `- [ ] ${s}`).join("\n")}\n`;
// a second pass with --after keeps the filled-in checklist
const mdFile = join(out, opt.after && existsSync(join(out, "notes.md")) ? "notes-after.md" : "notes.md");
writeFileSync(mdFile, md); writeFileSync(join(out, "notes.json"), JSON.stringify(json, null, 2));
console.log(`${notes.length} notes at ${FPS} fps -> ${mdFile}${skipped.length ? ` (${skipped.length} lines had no time)` : ""}`);

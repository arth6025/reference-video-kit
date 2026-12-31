// Redraw a film in code: every drawing is traced into flat shapes and written out as canvas code. No picture files in the result.
//   node scripts/redraw.mjs <video> <outdir> [--from 0] [--to 20] [--fps 15] [--colors 250] [--detail 1] [--crop w:h:x:y] [--trace-only]
// Writes <outdir>/code/sec-XXX.js, index.html (plays in a browser), replica.mp4 and side-by-side.mp4 (film left, code right).
// For practice and internal use. Publish only what you have the rights to.
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { execFileSync, spawn } from "node:child_process";
import { writeFileSync, readFileSync, mkdirSync, rmSync, statSync } from "node:fs";
import { cpus } from "node:os";
import { once } from "node:events";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ff = (args, o = {}) => execFileSync("ffmpeg", ["-v", "error", ...args], { maxBuffer: 4e9, ...o });

if (isMainThread) {
  const argv = process.argv.slice(2), opt = {}, rest = [];
  for (let i = 0; i < argv.length; i++) argv[i] === "--trace-only" ? (opt.traceOnly = true) : argv[i].startsWith("--") ? (opt[argv[i].slice(2)] = argv[++i]) : rest.push(argv[i]);
  if (rest.length < 2) { console.error("usage: redraw.mjs <video> <outdir> [--from s] [--to s] [--fps 15] [--colors 250] [--detail 1] [--crop w:h:x:y] [--trace-only]"); process.exit(1); }
  const [video, dir] = rest.map(r => resolve(r));
  const info = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", video]));
  const [cw, ch] = opt.crop ? opt.crop.split(":").map(Number) : [info.streams[0].width, info.streams[0].height];
  const FPS = +(opt.fps || 15), from = +(opt.from || 0), to = Math.min(+(opt.to || 1e9), +info.format.duration), total = Math.floor((to - from) * FPS);
  if (!(total > 0)) { console.error("Nothing to draw between those times."); process.exit(1); }
  const big = 1264, even = v => 2 * Math.round(v / 2);
  const W = cw >= ch ? big : even(big * cw / ch), H = cw >= ch ? even(big * ch / cw) : big;
  const crop = opt.crop ? `crop=${opt.crop},` : "", detail = +(opt.detail || 1), K = Math.min(250, +(opt.colors || 250));
  rmSync(join(dir, "code"), { recursive: true, force: true }); mkdirSync(join(dir, "code"), { recursive: true });
  const t0 = Date.now(), mins = () => ((Date.now() - t0) / 60000).toFixed(1) + " min";

  // one palette for the whole film, so colours never pop between drawings
  const raw = ff(["-ss", from, "-t", to - from, "-i", video, "-vf", `${crop}fps=${Math.min(3, 200 / (to - from))},scale=80:-2`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"].map(String));
  const skip = 3 * Math.max(1, Math.floor(raw.length / 3 / 90000)), px = [];
  for (let i = 0; i < raw.length - 2; i += skip) px.push([raw[i], raw[i + 1], raw[i + 2]]);
  let pal = Array.from({ length: K }, (_, i) => px[Math.floor((i + .5) * px.length / K)].slice());
  for (let it = 0; it < 14; it++) {
    const s = pal.map(() => [0, 0, 0, 0]);
    for (const p of px) { let m = 1e9, k = 0; for (let j = 0; j < K; j++) { const c = pal[j], d = (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2; if (d < m) { m = d; k = j; } } const q = s[k]; q[0] += p[0]; q[1] += p[1]; q[2] += p[2]; q[3]++; }
    pal = pal.map((v, j) => s[j][3] ? [s[j][0] / s[j][3], s[j][1] / s[j][3], s[j][2] / s[j][3]] : px[Math.floor(Math.random() * px.length)].slice());
  }
  pal = pal.map(v => v.map(Math.round));

  const jobs = []; for (let s = 0; s * FPS < total; s++) jobs.push(s);
  const secs = jobs.length; let shapes = 0, bytes = 0, done = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(8, cpus().length - 2)) }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { video, dir, W, H, FPS, from, total, crop, detail, pal } });
    const next = () => jobs.length ? w.postMessage(jobs.shift()) : w.terminate().then(ok);
    w.on("message", m => { shapes += m.shapes; bytes += m.bytes; if (++done % 5 === 0 || done === secs) console.log(`traced ${done}/${secs} s`); next(); }); w.on("error", no); next();
  })));
  const scale = 1080 / Math.min(W, H), CW = even(W * scale), CH = even(H * scale);
  writeFileSync(join(dir, "index.html"), page({ W, H, CW, CH, FPS, total, secs }));
  console.log(`${total} drawings, ${shapes.toLocaleString("en-US")} shapes, ${(bytes / 1e6).toFixed(0)} MB of code, ${mins()}`);
  if (!opt.traceOnly) {
    const puppeteer = (await import("puppeteer-core")).default;
    const exe = process.env.CHROME_PATH || execFileSync("hyperframes", ["browser", "path"], { encoding: "utf8" }).trim().split("\n").at(-1);
    const br = await puppeteer.launch({ executablePath: exe, headless: true, args: ["--allow-file-access-from-files", "--no-sandbox"], protocolTimeout: 600000 });
    const J = Math.min(6, Math.max(1, cpus().length - 4), total), tmp = join(dir, "parts"); mkdirSync(tmp, { recursive: true });
    await Promise.all(Array.from({ length: J }, async (_, j) => {
      const p = await br.newPage(), a = Math.floor(j * total / J), b = Math.floor((j + 1) * total / J);
      p.on("pageerror", e => console.error("PAGE", e.message)); await p.goto(pathToFileURL(join(dir, "index.html")) + "?render");
      const enc = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-pix_fmt", "yuv420p", join(tmp, `p${j}.mp4`)], { stdio: ["pipe", "inherit", "inherit"] });
      for (let f = a; f < b; f++) { const d = await p.evaluate(async f => { await draw(f); return document.querySelector("canvas").toDataURL("image/jpeg", .95); }, f); if (!enc.stdin.write(Buffer.from(d.split(",")[1], "base64"))) await once(enc.stdin, "drain"); }
      enc.stdin.end(); await once(enc, "close");
    }));
    await br.close();
    writeFileSync(join(tmp, "list.txt"), Array.from({ length: J }, (_, j) => `file 'p${j}.mp4'`).join("\n"));
    const rep = join(dir, "replica.mp4"); ff(["-y", "-f", "concat", "-safe", "0", "-i", join(tmp, "list.txt"), "-c", "copy", rep]); rmSync(tmp, { recursive: true });
    const h = CW >= CH ? even(960 * CH / CW) : 1080, w = CW >= CH ? 960 : even(1080 * CW / CH);
    ff(["-y", "-ss", String(from), "-t", String(total / FPS), "-i", video, "-i", rep, "-filter_complex", `[0:v]${crop}fps=30,scale=${w}:${h},setsar=1[a];[1:v]fps=30,scale=${w}:${h},setsar=1[b];[a][b]hstack[v]`, "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", join(dir, "side-by-side.mp4")]);
    console.log(`saved ${rep} (${(statSync(rep).size / 1e6).toFixed(0)} MB) and side-by-side.mp4, ${mins()}`);
  }
} else {
  const { video, dir, W, H, FPS, from, total, crop, detail, pal } = workerData, N = W * H, MIN_AREA = Math.round(9 / detail), EPS = 1 / detail;
  const VF = `${crop}fps=${FPS},hqdn3d=1.5:1.5:2:2,scale=${W}:${H}:flags=lanczos,bilateral=sigmaS=2.2:sigmaR=0.05`;
  const lut = new Uint8Array(64 ** 3);
  for (let r = 0; r < 64; r++) for (let g = 0; g < 64; g++) for (let b = 0; b < 64; b++) { let m = 1e9, k = 0; for (let j = 0; j < pal.length; j++) { const p = pal[j], d = (p[0] - r * 4 - 2) ** 2 + (p[1] - g * 4 - 2) ** 2 + (p[2] - b * 4 - 2) ** 2; if (d < m) { m = d; k = j; } } lut[r << 12 | g << 6 | b] = k; }
  const lab = new Uint8Array(N), prev = new Uint8Array(N), comp = new Int32Array(N), stack = new Int32Array(N);
  parentPort.on("message", sec => {
    const n = Math.min(FPS, total - sec * FPS), raw = ff(["-ss", String(from + sec), "-i", video, "-vf", VF, "-frames:v", String(n), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]);
    const got = Math.floor(raw.length / (N * 3)); let out = "", tot = 0;
    for (let f = 0; f < got; f++) {
      const o = f * N * 3;
      for (let i = 0; i < N; i++) {
        const p = o + i * 3, r = raw[p], g = raw[p + 1], b = raw[p + 2]; let k = lut[(r >> 2) << 12 | (g >> 2) << 6 | b >> 2];
        if (f) { const q = prev[i]; if (q !== k) { const A = pal[q], B = pal[k]; if (Math.hypot(A[0] - r, A[1] - g, A[2] - b) < Math.hypot(B[0] - r, B[1] - g, B[2] - b) + 4) k = q; } } // stay put unless the change is real
        lab[i] = k;
      }
      prev.set(lab); absorb(raw, o); comp.fill(-1);
      const S = []; let id = 0;
      for (let s = 0; s < N; s++) if (comp[s] < 0) {
        const c = flood(s, id, lab[s]); let R = 0, G = 0, B = 0; for (let i = 0; i < c; i++) { const p = o + stack[i] * 3; R += raw[p]; G += raw[p + 1]; B += raw[p + 2]; }
        const l = outline(s, id), q = simplify(l.p); if (q.length >= 6) S.push({ a: l.area, c: hex(R / c, G / c, B / c), q }); id++;
      }
      S.sort((x, y) => y.a - x.a);                    // big shapes first, details on top
      out += `at(${sec * FPS + f},()=>{\n` + S.map(s => `P('${s.c}',[${s.q.join()}]);`).join("\n") + `\n});\n`; tot += S.length;
    }
    writeFileSync(join(dir, "code", `sec-${String(sec).padStart(3, "0")}.js`), out);
    parentPort.postMessage({ shapes: tot, bytes: out.length });
  });
  // fill one region; leaves its pixels in stack[0..count)
  function flood(s, id, k) {
    let head = 0, n = 0; stack[n++] = s; comp[s] = id;
    while (head < n) { const i = stack[head++], x = i % W;
      if (x && comp[i - 1] < 0 && lab[i - 1] === k) { comp[i - 1] = id; stack[n++] = i - 1; } if (x < W - 1 && comp[i + 1] < 0 && lab[i + 1] === k) { comp[i + 1] = id; stack[n++] = i + 1; }
      if (i >= W && comp[i - W] < 0 && lab[i - W] === k) { comp[i - W] = id; stack[n++] = i - W; } if (i < N - W && comp[i + W] < 0 && lab[i + W] === k) { comp[i + W] = id; stack[n++] = i + W; } }
    return n;
  }
  // melt specks into the neighbour closest in colour, so nothing is left as a hole
  function absorb(raw, o) {
    comp.fill(-1); const ok = new Uint8Array(N).fill(1); let todo = [], id = 0;
    for (let s = 0; s < N; s++) if (comp[s] < 0) { const n = flood(s, id++, lab[s]); if (n < MIN_AREA) for (let i = 0; i < n; i++) { todo.push(stack[i]); ok[stack[i]] = 0; } }
    for (let pass = 0; pass < 40 && todo.length; pass++) {
      const rest = [], set = [];
      for (const i of todo) { const x = i % W, p = o + i * 3; let m = 1e9, k = -1; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && ok[j]) { const c = pal[lab[j]], d = (c[0] - raw[p]) ** 2 + (c[1] - raw[p + 1]) ** 2 + (c[2] - raw[p + 2]) ** 2; if (d < m) { m = d; k = lab[j]; } } k < 0 ? rest.push(i) : set.push(i, k); }
      for (let q = 0; q < set.length; q += 2) { lab[set[q]] = set[q + 1]; ok[set[q]] = 1; } todo = rest;
    }
  }
  function hex(r, g, b) { return "#" + [r, g, b].map(v => Math.min(255, Math.round(v / 3) * 3).toString(16).padStart(2, "0")).join(""); }
  // walk the pixel edges around one region, clockwise from its top-left corner
  function outline(s, id) {
    let x = s % W, y = (s / W) | 0; const x0 = x, y0 = y; let d = 0, area = 0; const p = [x, y], DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
    const inn = (a, b) => a >= 0 && b >= 0 && a < W && b < H && comp[b * W + a] === id;
    do { x += DX[d]; y += DY[d]; if (d === 0) area -= y; else if (d === 2) area += y;
      const [l, r] = d === 0 ? [inn(x, y - 1), inn(x, y)] : d === 1 ? [inn(x, y), inn(x - 1, y)] : d === 2 ? [inn(x - 1, y), inn(x - 1, y - 1)] : [inn(x - 1, y - 1), inn(x, y - 1)];
      const nd = !r ? (d + 1) & 3 : l ? (d + 3) & 3 : d; if (nd !== d) p.push(x, y); d = nd;
    } while (x !== x0 || y !== y0 || d !== 0);
    p.length -= 2; return { p, area: Math.abs(area) };
  }
  function simplify(p) { // Douglas-Peucker on a closed loop
    const n = p.length / 2; if (n < 5) return p; let far = 0, m = -1;
    for (let i = 1; i < n; i++) { const d = (p[2 * i] - p[0]) ** 2 + (p[2 * i + 1] - p[1]) ** 2; if (d > m) { m = d; far = i; } }
    const keep = new Uint8Array(n + 1); keep[0] = keep[far] = 1; const st = [[0, far], [far, n]];
    while (st.length) { const [a, b] = st.pop(), ax = p[2 * a], ay = p[2 * a + 1], bx = p[2 * (b % n)], by = p[2 * (b % n) + 1], L = Math.hypot(bx - ax, by - ay) || 1; let k = -1, mx = EPS;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((bx - ax) * (p[2 * i + 1] - ay) - (by - ay) * (p[2 * i] - ax)) / L; if (d > mx) { mx = d; k = i; } }
      if (k > 0) { keep[k] = 1; st.push([a, k], [k, b]); } }
    const q = []; for (let i = 0; i < n; i++) if (keep[i]) q.push(p[2 * i], p[2 * i + 1]); return q;
  }
}

function page({ W, H, CW, CH, FPS, total, secs }) {
  return `<!doctype html><meta charset="utf-8"><title>Redrawn in code</title>
<style>body{margin:0;background:#000;display:grid;place-items:center;min-height:100vh}canvas{max-width:100vw;max-height:100vh}</style>
<canvas width="${CW}" height="${CH}"></canvas>
<script>
// Every shape on screen comes from the P() calls in code/sec-XXX.js. No picture files.
const g=document.querySelector('canvas').getContext('2d',{alpha:false}),FPS=${FPS},TOTAL=${total},FR={},loaded={};
let shapes=[],shown=-1;
const at=(k,f)=>FR[k]=f, P=(c,p)=>shapes.push([c,path(p)]);
// long edges keep their corners, short ones are rounded off
function path(p){const n=p.length/2,o=new Path2D(),X=i=>p[2*((i+n)%n)],Y=i=>p[2*((i+n)%n)+1];
  o.moveTo((X(-1)+X(0))/2,(Y(-1)+Y(0))/2);
  for(let i=0;i<n;i++){const ax=X(i)-X(i-1),ay=Y(i)-Y(i-1),bx=X(i+1)-X(i),by=Y(i+1)-Y(i),la=Math.hypot(ax,ay),lb=Math.hypot(bx,by),mx=(X(i)+X(i+1))/2,my=(Y(i)+Y(i+1))/2;
    if(la>16&&lb>16&&(ax*bx+ay*by)/(la*lb)<.75){o.lineTo(X(i),Y(i));o.lineTo(mx,my)}else o.quadraticCurveTo(X(i),Y(i),mx,my)}
  o.closePath();return o}
const load=s=>loaded[s]??=new Promise((ok,no)=>{const e=document.createElement('script');e.src='code/sec-'+String(s).padStart(3,'0')+'.js';e.onload=()=>{e.remove();ok()};e.onerror=no;document.head.append(e)});
async function draw(k){k=Math.max(0,Math.min(TOTAL-1,k));if(k===shown)return;const s=Math.floor(k/FPS);await load(s);
  for(const o in loaded)if(o<s-1||o>s+2){delete loaded[o];for(let i=0;i<FPS;i++)delete FR[o*FPS+i]}
  if(!FR[k])return;                                     // the film ended a drawing early: keep the last one up
  shapes=[];FR[k]();shown=k;
  g.setTransform(${CW / W},0,0,${CH / H},0,0);g.fillStyle='#000';g.fillRect(0,0,${W},${H});g.lineJoin='round';
  shapes.forEach(([c,p],i)=>{g.fillStyle=g.strokeStyle=c;g.lineWidth=i<400?9:5;g.stroke(p);g.fill(p)});   // loose underpainting, so no gaps show
  for(const [c,p] of shapes){g.fillStyle=g.strokeStyle=c;g.lineWidth=1.5;g.stroke(p);g.fill(p)}}
if(!location.search.includes('render')){let t0;(async function loop(){await draw(0);t0??=performance.now();const k=Math.floor((performance.now()-t0)/1000*FPS)%TOTAL;load((Math.floor(k/FPS)+1)%${secs});await draw(k);requestAnimationFrame(play)})();
  async function play(){const k=Math.floor((performance.now()-t0)/1000*FPS)%TOTAL;load((Math.floor(k/FPS)+1)%${secs});await draw(k);requestAnimationFrame(play)}}
</script>`;
}

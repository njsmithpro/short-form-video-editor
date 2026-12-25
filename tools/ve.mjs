#!/usr/bin/env node
// ve: a short-form video editor for AI agents. Turns an edit plan (JSON) into a finished 9:16 video.
// Picture: HyperFrames (HTML rendered to video). Footage prep and audio master: ffmpeg.
// Commands: build, index, qc, sfx. Run `ve help`.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(TOOLS);
const HF = ["--yes", "hyperframes@0.9.77"];
// The renderer sends anonymous usage data by default; keep it off unless the user sets this to "0".
process.env.HYPERFRAMES_NO_TELEMETRY ??= "1";
const VENV_PY = path.join(ROOT, ".venv/bin/python");
const PY = process.env.VE_PYTHON || (fs.existsSync(VENV_PY) ? VENV_PY : "python3");
const SFX_DIR = process.env.VE_SFX_DIR || path.join(ROOT, "sfx/sfx-kit");
const haveSfxKit = () => fs.existsSync(path.join(SFX_DIR, "sounds.json"));

// ---------- small helpers ----------
const log = (...a) => console.error("[ve]", ...a);
function die(msg) { console.error("\n[ve] STOPPED: " + msg + "\n"); process.exit(1); }
function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28, ...opts });
  if (r.status !== 0 && !opts.allowFail) die(`${cmd} failed (${r.status}): ${(r.stderr || r.stdout || "").slice(-1500)}`);
  return r;
}
const ff = (args, opts) => sh("ffmpeg", ["-v", "error", "-y", ...args], opts);
const even = (n) => Math.max(2, Math.round(n / 2) * 2);
const r3 = (n) => Math.round(n * 1000) / 1000;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const hash = (o) => crypto.createHash("sha1").update(JSON.stringify(o)).digest("hex").slice(0, 12);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const readJSON = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
function merge(a, b) {
  if (b === undefined) return a;
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const o = { ...a };
    for (const k of Object.keys(b)) o[k] = merge(a[k], b[k]);
    return o;
  }
  return b;
}
function median(a) { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

function probe(file) {
  const r = sh("ffprobe", ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file], { allowFail: true });
  if (r.status !== 0) return null;
  const j = JSON.parse(r.stdout);
  const v = (j.streams || []).find((s) => s.codec_type === "video");
  const a = (j.streams || []).find((s) => s.codec_type === "audio");
  if (!v) return { dur: parseFloat(j.format?.duration || 0), hasAudio: !!a, video: false };
  // Display size: decode one frame, because rotation and clean-aperture metadata change what ffmpeg delivers.
  let w = v.width, h = v.height;
  const side = (v.side_data_list || []).filter((d) => Object.keys(d).length);
  if (side.length || v.tags?.rotate) {
    const tmp = path.join(process.env.TMPDIR || "/tmp", `ve_probe_${hash(file)}.jpg`);
    spawnSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-frames:v", "1", tmp]);
    const q = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", tmp], { encoding: "utf8" });
    const m = /(\d+),(\d+)/.exec(q.stdout || "");
    if (m) { w = +m[1]; h = +m[2]; }
    try { fs.unlinkSync(tmp); } catch {}
  }
  const [n, d] = (v.avg_frame_rate || v.r_frame_rate || "30/1").split("/").map(Number);
  return { video: true, w, h, fps: d ? n / d : 30, dur: parseFloat(j.format?.duration || v.duration || 0), hasAudio: !!a, codec: v.codec_name };
}

// ---------- style and footage checks ----------
// styles/native-tiktok.json is the base. A plan may name another style (a name in styles/, or a
// path to a .json file next to the plan) that only lists what differs, then override single values.
function loadStyle(plan) {
  let st = readJSON(path.join(ROOT, "styles/native-tiktok.json"));
  const name = typeof plan.style === "string" ? plan.style : "native-tiktok";
  if (name !== "native-tiktok") {
    const file = name.endsWith(".json") ? path.resolve(path.dirname(plan.__path), name) : path.join(ROOT, "styles", name + ".json");
    if (!fs.existsSync(file)) die(`Style "${name}" not found (looked for ${file}).`);
    st = merge(st, readJSON(file));
  }
  if (plan.overrides) st = merge(st, plan.overrides);
  return st;
}
// Footage in folders named for reference or competitor ads is refused: those are for study only.
function checkClip(file, what = "clip") {
  const abs = path.resolve(file);
  if (/[\\/](reference[-_ ]?ads?|competitors?|swipe[-_ ]?file)[\\/]/i.test(abs)) die(`${what} "${abs}" is in a reference or competitor folder. Those are for study only and cannot be used as footage.`);
  return abs;
}

// ---------- subject detection ----------
function detect(frames, labels = false) {
  const bin = path.join(TOOLS, "bin/subject");
  if (!fs.existsSync(bin)) {
    if (process.platform !== "darwin") die("Subject detection uses Apple Vision and needs macOS. See README.md, \"Other platforms\".");
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    log("compiling the subject detector (first run only)");
    sh("swiftc", ["-O", path.join(TOOLS, "subject.swift"), "-o", bin]);
  }
  const r = sh(bin, [...(labels ? ["--labels"] : []), ...frames]);
  return JSON.parse(r.stdout);
}
function focusOf(d) {
  const big = (arr) => (arr || []).slice().sort((a, b) => b.box[2] * b.box[3] - a.box[2] * a.box[3])[0];
  const f = big(d.faces);
  if (f && f.box[2] * f.box[3] > 0.004) return { x: f.box[0] + f.box[2] / 2, y: f.box[1] + f.box[3] * 0.45, kind: "face", box: f.box };
  const a = big(d.attention);
  if (a) return { x: a.box[0] + a.box[2] / 2, y: a.box[1] + a.box[3] / 2, kind: "subject", box: a.box };
  const o = big(d.objects);
  if (o) return { x: o.box[0] + o.box[2] / 2, y: o.box[1] + o.box[3] / 2, kind: "object", box: o.box };
  return { x: 0.5, y: 0.5, kind: "centre", box: [0.25, 0.25, 0.5, 0.5] };
}
function shotFocus(clip, tIn, dur, work) {
  const frames = [0.12, 0.5, 0.88].map((p, i) => {
    const f = path.join(work, `f_${hash([clip, tIn, dur, p])}.jpg`);
    if (!fs.existsSync(f)) ff(["-ss", String(r3(tIn + dur * p)), "-i", clip, "-frames:v", "1", "-vf", "scale=480:-2", f]);
    return f;
  });
  const ds = detect(frames).map(focusOf);
  const x = median(ds.map((d) => d.x)), y = median(ds.map((d) => d.y));
  const drift = Math.max(...ds.map((d) => Math.hypot(d.x - x, d.y - y)));
  return { x: r3(x), y: r3(y), kind: ds[1].kind, box: ds[1].box, drift: r3(drift) };
}

// ---------- voiceover ----------
function prepVoice(plan, st, out) {
  const vo = plan.voiceover;
  if (!vo) return null;
  const wav = path.join(out, "project/assets/vo.wav");
  const scriptP = path.join(out, "script.txt");
  if (plan.script) fs.writeFileSync(scriptP, plan.script.trim() + "\n");
  let src;
  if (vo.file) {
    src = path.resolve(path.dirname(plan.__path), vo.file);
    if (!fs.existsSync(src)) die(`Voiceover file not found: ${src}`);
    checkClip(src, "voiceover");
  } else if (vo.tts || plan.script) {
    if (!plan.script) die("voiceover.tts needs a script.");
    const v = { ...st.voice, ...(typeof vo.tts === "object" ? vo.tts : {}) };
    src = path.join(out, `tts_${hash([plan.script, v.voice, v.speed])}.wav`);
    if (!fs.existsSync(src)) {
      log(`voice: generating placeholder voiceover (${v.voice}, speed ${v.speed})`);
      sh("npx", [...HF, "tts", scriptP, "-o", src, "-v", v.voice, "-s", String(v.speed), "--json"], { env: { ...process.env, HYPERFRAMES_PYTHON: PY } });
    }
  } else die("voiceover needs a file, or tts plus a script.");
  const tighten = vo.tighten ?? st.voice.tighten;
  const af = [];
  if (tighten) af.push(`silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03:stop_periods=-1:stop_threshold=-45dB:stop_duration=${st.voice.maxGap}:stop_silence=${st.voice.keepGap}`);
  af.push("aresample=48000");
  ff(["-i", src, "-vn", "-af", af.join(","), "-ac", "1", wav]);
  const wordsP = path.join(out, `words_${hash([fs.statSync(wav).size, plan.script || "", tighten])}.json`);
  if (!fs.existsSync(wordsP)) {
    log("voice: timing every word (on-device transcription)");
    const args = [path.join(TOOLS, "transcribe.py"), wav, wordsP];
    if (plan.script) args.push("--script", scriptP);
    sh(PY, args);
  }
  const t = readJSON(wordsP);
  return { wav, words: t.words, heard: t.heard, match: t.script_match, dur: probe(wav).dur };
}

// ---------- timeline ----------
const normW = (w) => w.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, "");
function findPhrase(words, phrase, from) {
  const p = phrase.split(/\s+/).map(normW).filter(Boolean);
  for (let i = from; i <= words.length - p.length; i++) {
    let ok = true;
    for (let k = 0; k < p.length; k++) if (normW(words[i + k].text) !== p[k]) { ok = false; break; }
    if (ok) return i;
  }
  return -1;
}
function buildTimeline(plan, st, voice) {
  const shots = plan.shots.map((s, i) => ({ ...s, i }));
  let cursor = 0, t = 0;
  for (const s of shots) {
    if (s.say) {
      if (!voice) die(`Shot ${s.i + 1} uses "say" but the plan has no voiceover.`);
      const idx = findPhrase(voice.words, s.say, cursor);
      if (idx < 0) die(`Shot ${s.i + 1}: could not find "${s.say}" in the voiceover after word ${cursor}. Use the exact words from the script, in order.`);
      s.wordIndex = idx; cursor = idx + 1;
      s.start = s.i === 0 ? 0 : Math.max(0, voice.words[idx].start - 0.06);
    } else if (typeof s.start === "number") { /* explicit */ }
    else s.start = t;
    if (s.dur) t = s.start + s.dur; else t = s.start;
  }
  // A shot of the person who is talking has to play in step with the voice, or the lips drift.
  const voFile = plan.voiceover?.file && plan.voiceover.tighten === false ? path.resolve(path.dirname(plan.__path), plan.voiceover.file) : null;
  const talking = (s) => voFile && s.clip && path.resolve(path.dirname(plan.__path), s.clip) === voFile;
  // Land cuts exactly on the joins tighten.py made, or the old take flashes for a frame or two before it jumps.
  const joinsP = voFile && voFile + ".joins.json";
  const saved = joinsP && fs.existsSync(joinsP) ? readJSON(joinsP) : null;
  const joins = saved && saved.size === fs.statSync(voFile).size ? saved.joins : [];
  const joinFrame = (j) => Math.ceil(j * 30 - 0.5 - 1e-3) / 30;
  if (joins.length) {
    const order = [...shots].sort((a, b) => a.start - b.start);
    order.forEach((s, k) => {
      if (!k || !(talking(s) || talking(order[k - 1]))) return;
      const j = joins.reduce((a, b) => (Math.abs(b - s.start) < Math.abs(a - s.start) ? b : a));
      if (Math.abs(j - s.start) <= (s.say ? 0.2 : 0.06)) s.start = joinFrame(j);
    });
  }
  // Ending on the person: stop with the voice, instead of freezing on their last frame.
  const endsTalking = shots.length && talking([...shots].sort((a, b) => a.start - b.start).pop());
  const tail = endsTalking ? -1 / 30 : st.pacing.tail;
  const total = r3(plan.duration || (voice ? voice.dur + tail : Math.max(...shots.map((s) => s.start + (s.dur || 2)))));
  shots.sort((a, b) => a.start - b.start);
  shots.forEach((s, k) => {
    const next = shots[k + 1];
    s.end = next ? next.start : total;
    if (s.dur && !next) s.end = Math.min(total, s.start + s.dur);
    s.start = r3(Math.round(s.start * 30) / 30); s.end = r3(Math.round(s.end * 30) / 30);
    s.len = r3(s.end - s.start);
    if (s.in === "sync" || (s.in === undefined && talking(s))) s.in = s.start;
    if (talking(s) && (Math.abs(s.in - s.start) > 0.02 || (s.speed && s.speed !== 1))) s.lipWarning = true;
    if (talking(s)) { const j = joins.find((x) => { const f = joinFrame(x); return (f > s.start + 0.01 && f < s.start + 0.2) || (f < s.end - 0.01 && f > s.end - 0.2); }); if (j !== undefined) s.jumpWarning = r3(j); }
    if (s.len < 0.2) die(`Shot ${s.i + 1} would last ${s.len}s. Shots need at least 0.2s; check its "say" or "start".`);
  });
  return { shots, total: r3(Math.round(total * 30) / 30) };
}

// ---------- footage prep (ffmpeg) ----------
function prepShot(s, plan, st, region, out, warnings) {
  const work = path.join(out, "work"); fs.mkdirSync(work, { recursive: true });
  if (!s.clip) die(`Shot ${s.i + 1} has no clip. Every shot needs a video file.`);
  const clip = checkClip(path.resolve(path.dirname(plan.__path), s.clip));
  if (!fs.existsSync(clip)) die(`Shot ${s.i + 1}: clip not found: ${clip}`);
  const info = probe(clip);
  if (!info?.video) die(`Shot ${s.i + 1}: ${clip} is not a video.`);
  const tIn = s.in || 0;
  let avail = info.dur - tIn, speed = 1;
  if (avail <= 0.1) die(`Shot ${s.i + 1}: "in" (${tIn}s) is past the end of ${path.basename(clip)} (${r3(info.dur)}s).`);
  if (s.speed) speed = s.speed;
  let srcDur = s.len * speed;
  if (srcDur > avail) {
    speed = clamp(avail / s.len, 0.6, speed); srcDur = Math.min(avail, s.len * speed);
    warnings.push(`Shot ${s.i + 1} (${path.basename(clip)}): only ${r3(avail)}s of footage for a ${s.len}s slot; ${speed < 1 ? `slowed to ${Math.round(speed * 100)}%` : ""}${srcDur / speed < s.len - 0.05 ? " and the last frame is held" : ""}.`);
  }
  // focus and crop
  const auto = shotFocus(clip, tIn, srcDur, work);
  const fx = Array.isArray(s.focus) ? s.focus[0] : auto.x, fy = Array.isArray(s.focus) ? s.focus[1] : auto.y;
  const aspect = region.w / region.h;
  let cw0 = info.w, ch0 = info.w / aspect;
  if (ch0 > info.h) { ch0 = info.h; cw0 = info.h * aspect; }
  const [tx, ty] = st.reframe.target, [tolx, toly] = st.reframe.tolerance;
  const place = (rf) => {
    const cw = cw0 / rf, ch = ch0 / rf;
    const x = clamp(fx * info.w - cw * tx, 0, info.w - cw), y = clamp(fy * info.h - ch * ty, 0, info.h - ch);
    return { cw, ch, x, y, px: (fx * info.w - x) / cw, py: (fy * info.h - y) / ch };
  };
  let rf = typeof s.reframe === "number" ? s.reframe : 1, c = place(rf);
  if (typeof s.reframe !== "number" && st.reframe.auto && s.reframe !== false) {
    const minCw = Math.min(cw0, Math.max(600, region.w * 0.6));
    while ((Math.abs(c.px - tx) > tolx || Math.abs(c.py - ty) > toly) && rf + 0.05 <= st.reframe.max && cw0 / (rf + 0.05) >= minCw) { rf = r3(rf + 0.05); c = place(rf); }
  }
  const scaleUp = region.w / c.cw;
  if (scaleUp > 1.6) {   // one line per clip, not one per shot
    const head = `${path.basename(clip)} is small (${info.w}x${info.h})`, line = `${head}: enlarged to fill the screen, so it may look a little soft.`;
    if (!warnings.some((w) => w.startsWith(head))) warnings.push(line);
  }
  const k = clamp(c.cw / region.w, 1, st.zoom.headroom);
  const ow = even(region.w * k), oh = even(region.h * k), RW = region.w, RH = region.h, fps = st.canvas.fps;
  const frames = Math.round(s.len * fps);
  const chain = [`crop=${even(c.cw)}:${even(c.ch)}:${Math.round(c.x)}:${Math.round(c.y)}`, `scale=${ow}:${oh}:flags=lanczos`];
  if (speed !== 1) chain.push(`setpts=PTS/${speed}`);
  chain.push(`fps=${fps}`, `tpad=stop_mode=clone:stop_duration=${r3(Math.max(0, s.len - srcDur / speed) + 0.3)}`, "format=gbrp");
  let graph = `[0:v]${chain.join(",")}[s0]`, cur = "s0";
  const inputs = ["-ss", String(tIn), "-t", String(r3(srcDur)), "-i", clip];
  // Highlight: blur or darken everything outside a soft ellipse, faded in and out.
  if (s.highlight) {
    const h = s.highlight, type = h.type || "dim", at = h.at || [c.px, c.py], sz = h.size || st.highlight.size;
    const cx = r3(at[0] * ow), cy = r3(at[1] * oh), rx = r3((sz[0] * ow) / 2 * 1.35), ry = r3((sz[1] * oh) / 2 * 1.35);
    const gain = type === "blur" ? 1 : (h.strength ?? st.highlight.dim);
    const mask = path.join(work, `mask_${hash([ow, oh, cx, cy, rx, ry, gain])}.png`);
    if (!fs.existsSync(mask)) ff(["-f", "lavfi", "-i", `color=black:s=${ow}x${oh}`, "-frames:v", "1", "-vf", `format=gray,geq=lum='${255 * gain}*clip((hypot((X-${cx})/${rx},(Y-${cy})/${ry})-0.66)/0.34,0,1)'`, mask]);
    inputs.push("-loop", "1", "-framerate", String(fps), "-t", String(r3(s.len + 0.5)), "-i", mask);
    const from = h.from ?? 0.25, to = Math.min(h.to ?? s.len + 1, s.len + 1), fd = st.highlight.fade;
    const alpha = `clip((T-${r3(from)})/${fd},0,1)*clip((${r3(to)}-T)/${fd},0,1)`;
    const over = type === "blur" ? `gblur=sigma=${r3(st.highlight.blurSigma * k)},eq=brightness=-0.06:saturation=0.85,format=gbrp` : "drawbox=c=black:t=fill,format=gbrp";
    graph += `;[s0]split=3[ha][hb][hc];[hb]${over}[ho];[1:v]format=gbrp[hm];[ha][ho][hm]maskedmerge[hh];[hc][hh]blend=all_expr='A*(1-${alpha})+B*${alpha}'[s1]`;
    cur = "s1";
  }
  // Hide: blur small static patches (a badge, a face in the background). Positions are fractions of the finished frame.
  (s.hide || []).forEach((h, hi) => {
    const sz = h.size || [0.2, 0.08];
    const cx = r3(h.at[0] * ow), cy = r3(h.at[1] * oh), rx = r3((sz[0] * ow) / 2), ry = r3((sz[1] * oh) / 2);
    const mask = path.join(work, `hide_${hash([ow, oh, cx, cy, rx, ry])}.png`);
    if (!fs.existsSync(mask)) ff(["-f", "lavfi", "-i", `color=black:s=${ow}x${oh}`, "-frames:v", "1", "-vf", `format=gray,geq=lum='255*clip((1.15-hypot((X-${cx})/${rx},(Y-${cy})/${ry}))/0.3,0,1)'`, mask]);
    const idx = inputs.filter((x) => x === "-i").length;
    inputs.push("-loop", "1", "-framerate", String(fps), "-t", String(r3(s.len + 0.5)), "-i", mask);
    graph += `;[${cur}]split[xa${hi}][xb${hi}];[xb${hi}]gblur=sigma=${r3(22 * k)},format=gbrp[xo${hi}];[${idx}:v]format=gbrp[xm${hi}];[xa${hi}][xo${hi}][xm${hi}]maskedmerge[x${hi}]`;
    cur = `x${hi}`;
  });
  // Zoom, anchored on the focus point so the point of interest stays put.
  const zp = s.zoomPlan || { type: "none" }, fxp = r3(c.px), fyp = r3(c.py);
  let Z = "1", ss = 1;
  if (zp.type === "push") { Z = `(1+${r3(zp.to - 1)}*t/${s.len})`; ss = 2; }
  else if (zp.type === "pull") { Z = `(${zp.to}-${r3(zp.to - 1)}*t/${s.len})`; ss = 2; }
  else if (zp.type === "punch") Z = `if(lt(t,${r3(zp.at - s.start)}),1,${zp.to})`;
  if (Z === "1") graph += `;[${cur}]scale=${RW}:${RH}:flags=lanczos,format=yuv420p[v]`;
  else graph += `;[${cur}]scale=w='${ss * RW}*${Z}':h='${ss * RH}*${Z}':eval=frame:flags=bicubic,crop=${ss * RW}:${ss * RH}:x='${ss * RW * fxp}*(${Z}-1)':y='${ss * RH * fyp}*(${Z}-1)'${ss > 1 ? `,scale=${RW}:${RH}:flags=area` : ""},format=yuv420p[v]`;
  const key = hash([clip, fs.statSync(clip).size, tIn, s.len, speed, graph]);
  const shotsDir = path.join(out, "work/shots"); fs.mkdirSync(shotsDir, { recursive: true });
  const file = path.join(shotsDir, `s${String(s.i + 1).padStart(2, "0")}_${key}.mp4`);
  if (!fs.existsSync(file)) ff([...inputs, "-filter_complex", graph, "-map", "[v]", "-frames:v", String(frames), "-an", "-r", String(fps), "-c:v", "libx264", "-preset", "veryfast", "-crf", "13", "-pix_fmt", "yuv420p", "-color_range", "tv", "-video_track_timescale", "15360", file]);
  const subj = [(auto.box[0] * info.w - c.x) / c.cw, (auto.box[1] * info.h - c.y) / c.ch, (auto.box[2] * info.w) / c.cw, (auto.box[3] * info.h) / c.ch].map(r3);
  return { ...s, subjectBox: subj, src: clip, file, frames, info, crop: c, reframe: rf, focusAuto: auto, focus: { x: fxp, y: fyp, kind: Array.isArray(s.focus) ? "set by plan" : auto.kind }, speed };
}

// Join the prepared shots into one base video (the only video the HTML layer has to play).
function buildBase(shots, st, regions, proj, total) {
  const work = path.join(path.dirname(proj), "work");
  const cat = (list, name) => {
    const txt = path.join(work, name + ".txt"), o = path.join(work, name + ".mp4");
    fs.writeFileSync(txt, list.map((s) => `file '${s.file.replace(/'/g, "'\\''")}'`).join("\n") + "\n");
    ff(["-f", "concat", "-safe", "0", "-i", txt, "-c", "copy", "-movflags", "+faststart", o]);
    return o;
  };
  const top = cat(shots.filter((s) => s.track !== "bottom"), "track_main");
  const dest = path.join(proj, "assets/base.mp4");
  if (!regions.bottom) { fs.copyFileSync(top, dest); return dest; }
  const bot = cat(shots.filter((s) => s.track === "bottom"), "track_bottom");
  const { width: W, height: H } = st.canvas, R = regions;
  ff(["-i", top, "-i", bot, "-filter_complex", `color=black:s=${W}x${H}:r=${st.canvas.fps}:d=${total}[bg];[bg][0:v]overlay=${R.main.x}:${R.main.y}:shortest=1[a];[a][1:v]overlay=${R.bottom.x}:${R.bottom.y}[v]`, "-map", "[v]", "-t", String(total), "-c:v", "libx264", "-preset", "veryfast", "-crf", "13", "-pix_fmt", "yuv420p", dest]);
  return dest;
}

// ---------- zooms ----------
function planZooms(shots, st, voice) {
  let n = 0;
  for (const s of shots) {
    let z = s.zoom ?? (st.zoom.auto ? "auto" : "none");
    if (typeof z === "string") z = { type: z };
    if (z.type === "auto") {
      if (s.len < st.zoom.minShotForMove) z = { type: "none" };
      else { z = { type: n % 2 === 0 ? "push" : "punch" }; n++; }
    }
    if (z.type === "punch") {
      let at = z.at;
      if (typeof at === "string" && voice) {
        const idx = findPhrase(voice.words, at, Math.max(0, (s.wordIndex ?? 0)));
        at = idx >= 0 ? voice.words[idx].start : undefined;
      } else if (typeof at === "number") at = s.start + at;
      if (at === undefined) {
        const mid = s.start + s.len * 0.5;
        const cands = (voice?.words || []).filter((w) => w.start > s.start + 0.45 && w.start < s.end - 0.4);
        at = cands.length ? cands.sort((a, b) => Math.abs(a.start - mid) - Math.abs(b.start - mid))[0].start : mid;
      }
      if (at <= s.start + 0.15 || at >= s.end - 0.15) z = { type: "push" };
      else z = { ...z, at: r3(Math.round(at * 30) / 30), to: z.to || st.zoom.punch };
    }
    if (z.type === "push" || z.type === "pull") z.to = z.to || st.zoom.push;
    s.zoomPlan = z;
  }
}

// ---------- captions ----------
const MIN_CAPTION = 0.35;   // seconds; anything shorter flashes past
function buildCaptions(words, shots, st, plan) {
  const c = st.captions, groups = [];
  let cur = [];
  const flush = () => { if (cur.length) groups.push(cur); cur = []; };
  const cuts = shots.map((s) => s.start).filter((t) => t > 0);
  const mid = (w) => (w.start + w.end) / 2;
  const cutBetween = (a, b) => cuts.some((t) => t > mid(a) && t <= mid(b));   // a caption never runs across a cut
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    const len = cur.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
    if (cur.length && (cur.length >= c.maxWords || len > c.maxChars || cutBetween(words[i - 1], w))) flush();
    cur.push(w);
    const endsSentence = /[.!?…]["')]?$/.test(w.text), endsClause = /[,;:—–]$/.test(w.text);
    const gap = next ? next.start - w.end : 9;
    const cutNext = next && cuts.some((t) => Math.abs(t - next.start) < 0.12);
    if (endsSentence || gap >= 0.3 || (endsClause && cur.length >= 2) || (cutNext && cur.length >= 2)) flush();
  }
  flush();
  // avoid a lonely one-word group by joining it to the previous short group in the same sentence
  for (let i = groups.length - 1; i > 0; i--) {
    const g = groups[i], p = groups[i - 1];
    if (g.length === 1 && p.length <= 2 && !cutBetween(p[p.length - 1], g[0]) && !/[.!?]$/.test(p[p.length - 1].text) && g[0].start - p[p.length - 1].end < 0.3 && p.map((x) => x.text).join(" ").length + g[0].text.length < c.maxChars) { groups.splice(i - 1, 2, [...p, ...g]); }
  }
  // a caption too short to read joins a neighbour on the same side of the cut, one word over the limit if needed
  const shown = (i) => (groups[i + 1] && groups[i + 1][0].start - groups[i][groups[i].length - 1].end < 0.3 ? groups[i + 1][0].start : groups[i][groups[i].length - 1].end + 0.25) - groups[i][0].start;
  const fits = (a, b) => a && b && !cutBetween(a[a.length - 1], b[0]) && !/[.!?…]["')]?$/.test(a[a.length - 1].text) && b[0].start - a[a.length - 1].end < 0.3 && a.length + b.length <= c.maxWords + 1 && [...a, ...b].map((x) => x.text).join(" ").length <= c.maxChars + 4;
  for (let i = groups.length - 1; i >= 0; i--) {
    if (shown(i) >= MIN_CAPTION) continue;
    if (fits(groups[i], groups[i + 1])) groups.splice(i, 2, [...groups[i], ...groups[i + 1]]);
    else if (fits(groups[i - 1], groups[i])) groups.splice(i - 1, 2, [...groups[i - 1], ...groups[i]]);
  }
  const emph = new Set((plan.emphasis || []).map(normW));
  const out = groups.map((g) => ({ words: g, start: Math.max(0.1, g[0].start - c.lead), end: g[g.length - 1].end }));
  out.forEach((g, i) => {
    const next = out[i + 1];
    if (i > 0) g.start = Math.max(g.start, out[i - 1].end);
    g.end = next && next.start - g.end < c.holdGap ? Math.max(g.start + 0.2, next.words[0].start - c.lead) : g.end + 0.25;
    const before = cuts.filter((t) => t > g.start && t <= mid(g.words[0])).pop();
    if (before) g.start = before;
    const cut = cuts.find((t) => t > g.start + 0.01 && t < g.end);
    if (cut) g.end = cut;
    g.start = r3(g.start); g.end = r3(g.end);
    const clean = (t, last) => {
      let x = last ? t.replace(/[,;:]+$/g, "") : t.replace(/[;:]+$/g, "");
      if (last) x = x.replace(new RegExp(`[.…](?=["')]?$)`, "g"), "");
      else x = x.replace(/[.…]+$/g, "");
      if (c.case === "upper") x = x.toUpperCase(); else if (c.case === "lower") x = x.toLowerCase();
      return x;
    };
    g.text = g.words.map((w, k) => clean(w.text, k === g.words.length - 1)).join(" ");
    g.html = g.words.map((w, k) => { const t = esc(clean(w.text, k === g.words.length - 1)); return emph.has(normW(w.text)) && c.emphasisColor ? `<b style="color:${c.emphasisColor}">${t}</b>` : t; }).join(" ");
    const sh_ = shots.filter((s) => s.start <= g.start + 0.05).pop();
    g.y = sh_?.captionY || c.y;
  });
  return out;
}
function srt(groups) {
  const tc = (t) => { const ms = Math.round(t * 1000); const p = (n, l = 2) => String(n).padStart(l, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
  return groups.map((g, i) => `${i + 1}\n${tc(g.start)} --> ${tc(g.end)}\n${g.text}\n`).join("\n");
}

// ---------- sound effects ----------
let SFX = null;
function sfxMeta(id) {
  if (!SFX) { SFX = {}; for (const s of readJSON(path.join(SFX_DIR, "sounds.json")).sounds) SFX[s.id] = s; }
  return SFX[id];
}
function planSfx(shots, overlays, st, plan) {
  if (!st.sfx.enabled || plan.sfx === false || !haveSfxKit()) return [];
  const ev = [];
  let cutN = 0;
  for (const s of shots) {
    if (s.start > 0.05 && s.sfx !== "none") {
      if (s.sfx && s.sfx !== "auto") ev.push({ t: s.start, kind: "cut", id: s.sfx, pri: 3 });
      else { cutN++; if (cutN % st.sfx.cutEvery === 0) ev.push({ t: s.start, kind: "cut", pri: 1 }); }
    }
    if (s.zoomPlan?.type === "punch") ev.push({ t: s.zoomPlan.at, kind: "punch", pri: 2 });
    if (s.highlight) ev.push({ t: s.start + (s.highlight.from ?? 0.25), kind: "highlight", pri: 2 });
  }
  for (const o of overlays) if (o.start > 0.2 && o.sfx !== false) ev.push({ t: o.start, kind: o.kind === "cta" ? "cta" : "text", pri: o.kind === "cta" ? 3 : 2 });
  ev.sort((a, b) => b.pri - a.pri || a.t - b.t);
  const kept = [];
  for (const e of ev) if (!kept.some((k) => Math.abs(k.t - e.t) < st.sfx.minGap)) kept.push(e);
  kept.sort((a, b) => a.t - b.t);
  const count = {}, recent = [];
  for (const e of kept) {
    if (!e.id) {
      const pool = st.sfx[e.kind] || [];
      count[e.kind] = (count[e.kind] || 0);
      // Never the same sound twice within 20 seconds. If every choice was just used, this moment stays quiet.
      const order = pool.map((_, k) => pool[(count[e.kind] + k) % pool.length]);
      const pick = order.find((id) => !recent.some((x) => x.id === id && e.t - x.t < 20));
      if (!pick) continue;
      count[e.kind]++; e.id = pick;
    }
    recent.push({ id: e.id, t: e.t });
    const m = sfxMeta(e.id);
    if (!m) die(`Sound effect "${e.id}" is not in the sound kit. Run: ve sfx <word> to search.`);
    e.file = path.join(SFX_DIR, m.file); e.sync = m.sync?.at || 0; e.dur = m.duration;
    e.start = r3(Math.max(0, e.t - e.sync));
  }
  return kept.filter((e) => e.file);
}

// ---------- HTML ----------
function textCss(look, size, st) {
  const sw = Math.round(size * st.captions.strokeRatio * 2);
  if (look === "box") return `font-size:${size}px;color:#000;background:#fff;padding:0.14em 0.42em;border-radius:0.28em;-webkit-box-decoration-break:clone;box-decoration-break:clone;line-height:1.5;`;
  if (look === "pill") return `font-size:${size}px;color:#000;background:#fff;padding:0.3em 0.75em;border-radius:999px;text-transform:uppercase;letter-spacing:0.02em;line-height:1.2;`;
  const r = sw / 2, pts = [];
  for (const [rad, n] of [[r, 32], [r * 0.6, 16], [r * 0.25, 8]]) for (let i = 0; i < n; i++) pts.push(`${r3(Math.cos((i / n) * 2 * Math.PI) * rad)}px ${r3(Math.sin((i / n) * 2 * Math.PI) * rad)}px 0 ${st.captions.stroke}`);
  return `font-size:${size}px;color:${st.captions.fill};text-shadow:${pts.join(",")};line-height:1.16;padding:0 ${Math.ceil(r)}px;`;
}
function buildHtml({ plan, st, shots, groups, overlays, sfx, voice, music, total, regions, hideCaptions }) {
  const { width: W, height: H } = st.canvas, S = st.safe;
  const id2 = (n) => String(n).padStart(2, "0");
  let tl = "";
  const vids = `<video id="base" class="clip" data-start="0" data-duration="${total}" data-track-index="1" src="assets/base.mp4" muted playsinline style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover"></video>\n`;
  let ov = "";
  overlays.forEach((o, k) => {
    const idn = `ov${id2(k + 1)}`, mw = o.maxWidth || S.w;
    ov += `<div id="${idn}" class="clip txt" data-start="${o.start}" data-duration="${r3(o.end - o.start)}" data-track-index="5" style="left:${(W - mw) / 2}px;width:${mw}px;top:${o.y - 300}px;height:600px"><span id="${idn}s" style="${textCss(o.look, o.size, st)}">${esc(o.text).replace(/\n/g, "<br>")}</span></div>\n`;
    if (o.start > 0.05) tl += `tl.fromTo("#${idn}s",{scale:0.88,opacity:0},{scale:1,opacity:1,duration:0.14,ease:"back.out(2.2)"},${o.start});\n`;
  });
  let caps = "";
  groups.forEach((g, k) => {
    caps += `<div id="cap${String(k + 1).padStart(3, "0")}" class="clip txt" data-start="${g.start}" data-duration="${r3(g.end - g.start)}" data-track-index="6" style="left:${S.x}px;width:${S.w}px;top:${g.y - 200}px;height:400px"><span style="${textCss("stroke", st.captions.size, st)}">${g.html}</span></div>\n`;
  });
  let aud = "";
  if (voice) aud += `<audio id="vo" class="clip" data-start="0" data-duration="${r3(Math.min(voice.dur, total))}" data-track-index="8" data-volume="${st.voice.volume}" src="assets/vo.wav"></audio>\n`;
  if (music) aud += `<audio id="music" class="clip" data-start="0" data-duration="${total}" data-track-index="9" data-volume="${music.volume}" data-fade-in="0.3" data-fade-out="0.8" src="assets/${music.name}"></audio>\n`;
  sfx.forEach((e, k) => { aud += `<audio id="sfx${id2(k + 1)}" class="clip" data-start="${e.start}" data-duration="${r3(Math.min(e.dur, total - e.start))}" data-track-index="${10 + (k % 3)}" data-volume="${e.volume ?? st.sfx.volume}" src="assets/sfx/${path.basename(e.file)}"></audio>\n`; });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=${W}, height=${H}" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
@font-face { font-family: "${st.font.family}"; src: url("assets/fonts/${st.font.file}"); font-weight: 300 900; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
#root { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #000; }
.layer { position: absolute; inset: 0; pointer-events: none; }
.shot { position: absolute; overflow: hidden; }
.cam, .hl { position: absolute; inset: 0; }
.cam > video { z-index: 0; }
.hl { z-index: 3; }
.cam video { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
.txt { position: absolute; display: flex; align-items: center; justify-content: center; text-align: center; overflow: visible; }
.txt span { font-family: "${st.font.family}", sans-serif; font-weight: ${st.font.weight}; text-wrap: balance; display: inline-block; max-width: 100%; }
.seam { position: absolute; left: 0; width: ${W}px; background: #000; }
</style>
</head>
<body>
<!-- Made by ve. Edit your plan and rebuild, or adjust here by hand. -->
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
<div class="layer" id="video-layer" style="z-index:1">
${vids}</div>
<div class="layer" id="text-layer" style="z-index:5" data-layout-allow-overlap>
${ov}</div>
<div class="layer" id="captions-layer" style="z-index:6${hideCaptions ? ";display:none" : ""}">
${caps}</div>
${aud}</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
${tl}window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>
`;
}

// ---------- QC ----------
function loudness(file) {
  const r = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { allowFail: true });
  const tail = (r.stderr || "").split("Summary:").pop() || "";
  const I = /I:\s*(-?[\d.]+) LUFS/.exec(tail), P = /Peak:\s*(-?[\d.]+) dBFS/.exec(tail);
  return { lufs: I ? parseFloat(I[1]) : null, peak: P ? parseFloat(P[1]) : null };
}
function contactSheet(video, times, outFile, st, perRow = 6) {
  const dir = path.dirname(outFile), tmp = [];
  const S = st.safe, sc = 360 / st.canvas.width;
  times.forEach((t, i) => {
    const f = path.join(dir, `_f${i}.jpg`);
    ff(["-ss", String(Math.max(0, t)), "-i", video, "-frames:v", "1", "-vf", `drawbox=x=${S.x}:y=${S.y}:w=${S.w}:h=${S.h}:color=yellow@0.55:t=3,scale=${Math.round(st.canvas.width * sc)}:-2,format=yuvj420p`, f]);
    if (fs.existsSync(f)) tmp.push(f);
  });
  if (!tmp.length) return;
  const rows = Math.ceil(tmp.length / perRow);
  const inputs = tmp.flatMap((f) => ["-i", f]);
  const layout = tmp.map((_, i) => `${(i % perRow) * 362}_${Math.floor(i / perRow) * 642}`).join("|");
  ff([...inputs, "-filter_complex", tmp.length > 1 ? `${tmp.map((_, i) => `[${i}:v]format=rgb24[i${i}]`).join(";")};${tmp.map((_, i) => `[i${i}]`).join("")}xstack=inputs=${tmp.length}:layout=${layout}:fill=black` : "format=rgb24", "-frames:v", "1", "-q:v", "3", outFile]);
  tmp.forEach((f) => fs.unlinkSync(f));
  return rows;
}
// ---------- build ----------
function cmdBuild(args) {
  const planPath = path.resolve(args.find((a) => !a.startsWith("--")) || die("Usage: ve build <plan.json> [--draft] [--no-render]"));
  const plan = readJSON(planPath); plan.__path = planPath;
  const st = loadStyle(plan);
  if (args.includes("--draft")) { st.render.quality = "draft"; st.render.clean = false; }
  if (!Array.isArray(plan.shots) || !plan.shots.length) die("The plan needs a shots list.");
  const title = slug(plan.title || path.basename(planPath, ".json"));
  const out = path.join(process.env.VE_OUT ? path.resolve(process.env.VE_OUT) : path.join(path.dirname(planPath), "renders"), title);
  const proj = path.join(out, "project");
  fs.mkdirSync(path.join(proj, "assets/fonts"), { recursive: true });
  fs.mkdirSync(path.join(proj, "assets/sfx"), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, "assets/fonts"))) fs.copyFileSync(path.join(ROOT, "assets/fonts", f), path.join(proj, "assets/fonts", f));
  if (planPath !== path.join(out, "plan.json")) fs.copyFileSync(planPath, path.join(out, "plan.json"));
  const warnings = [];
  if (st.sfx.enabled && plan.sfx !== false && !haveSfxKit()) warnings.push("Sound kit not installed, so there are no sound effects. Run setup.sh.");
  const { width: W, height: H } = st.canvas;

  // layout regions
  const regions = { main: { x: 0, y: 0, w: W, h: H } };
  const lay = plan.layout || {};
  if (lay.type === "split") {
    const seam = lay.seam || 900, bar = lay.bar ?? 8;
    regions.main = { x: 0, y: 0, w: W, h: seam - bar / 2 };
    regions.bottom = { x: 0, y: seam + bar / 2, w: W, h: H - seam - bar / 2 };
    if (bar) regions.seam = { y: seam - bar / 2, h: bar };
    st.captions.y = lay.captionY || seam;
    st.reframe.target = [0.5, 0.5];
  }

  log(`style ${typeof plan.style === "string" ? plan.style : "native-tiktok"} · ${W}x${H}`);
  const voice = prepVoice(plan, st, out);
  if (voice && plan.script && voice.match !== null && voice.match < 0.9) warnings.push(`The voiceover matches the script only ${Math.round(voice.match * 100)}%. Captions may drift; check the wording.`);
  const { shots: timed, total } = buildTimeline(plan, st, voice);
  log(`timeline: ${timed.length} shots, ${total}s`);
  planZooms(timed, st, voice);
  let shots = timed.map((s) => prepShot(s, plan, st, regions.main, out, warnings));
  if (lay.type === "split") {
    const b = lay.bottom || die('layout.type "split" needs layout.bottom: { "clip": ..., "in": 0 }');
    const list = Array.isArray(b) ? b : [b];
    let t = 0;
    list.forEach((x, k) => {
      const s = { ...x, i: timed.length + k, track: "bottom", start: x.start ?? t, zoomPlan: { type: "none" } };
      s.end = list[k + 1]?.start ?? total; s.len = r3(s.end - s.start); t = s.end;
      shots.push(prepShot(s, plan, st, regions.bottom, out, warnings));
    });
  }
  if (st.banned_words?.length) {
    const re = new RegExp(st.banned_words.join("|"), "i");
    for (const s of shots) {
      // Read text at full source resolution, every ~0.35 s, inside the same crop the shot uses.
      const n = Math.min(8, Math.max(2, Math.ceil(s.len / 0.35))), c = s.crop;
      const fr = Array.from({ length: n }, (_, i) => {
        const f = path.join(out, "work", `ocr_${hash([s.src, s.in || 0, s.len, i, n, c.x, c.y, c.cw])}.jpg`);
        if (!fs.existsSync(f)) ff(["-ss", String(r3((s.in || 0) + (s.len * s.speed * (i + 0.5)) / n)), "-i", s.src, "-frames:v", "1", "-vf", `crop=${even(c.cw)}:${even(c.ch)}:${Math.round(c.x)}:${Math.round(c.y)}`, "-q:v", "3", f]);
        return f;
      }).filter((f) => fs.existsSync(f));
      const bin = path.join(TOOLS, "bin/subject");
      const seen = JSON.parse(sh(bin, ["--text", ...fr]).stdout).flatMap((d) => d.text || []).filter((t) => re.test(t.s.replace(/[^a-z]/gi, "")) || re.test(t.s));
      if (seen.length) warnings.push(`Shot ${s.i + 1} (${path.basename(s.src)}): a banned word is readable in the picture ("${seen[0].s}"). Re-crop, pick another take, or hide it.`);
    }
  }
  buildBase(shots, st, regions, proj, total);

  // text overlays
  const overlays = [];
  if (plan.hook?.text) overlays.push({ kind: "hook", text: plan.hook.text, start: 0, end: plan.hook.until || Math.min(total, 2.6), y: plan.hook.y || st.hook.y, size: plan.hook.size || st.hook.size, look: plan.hook.look || st.hook.look, maxWidth: st.hook.maxWidth });
  for (const s of shots) if (s.label) overlays.push({ kind: "label", text: st.label.case === "upper" ? s.label.toUpperCase() : s.label, start: r3(s.start + 0.08), end: s.end, y: s.labelY || st.label.y, size: st.label.size, look: st.label.look });
  if (plan.cta?.text) {
    const main = shots.filter((s) => s.track !== "bottom");
    const from = typeof plan.cta.from === "number" ? plan.cta.from : main[main.length - 1].start + 0.1;
    overlays.push({ kind: "cta", text: plan.cta.text, start: r3(from), end: total, y: plan.cta.y || st.cta.y, size: plan.cta.size || st.cta.size, look: plan.cta.look || st.cta.look, maxWidth: st.hook.maxWidth });
  }
  for (const o of plan.text || []) overlays.push({ kind: "text", look: "stroke", size: st.label.size, y: st.label.y, ...o });
  overlays.sort((a, b) => a.start - b.start);

  if (st.banned_words?.length) {
    const re = new RegExp(st.banned_words.join("|"), "i");
    const hits = [...overlays.map((o) => o.text), plan.script || ""].filter((t) => re.test(t));
    if (hits.length) warnings.push(`A banned word appears in the script or on-screen text ("${hits[0].slice(0, 50)}").`);
  }
  // Text appears and goes exactly on a frame, so nothing hangs over a cut.
  const onFrame = (t) => Math.max(0, r3(Math.round(t * st.canvas.fps) / st.canvas.fps - 0.005));
  for (const s of shots) if (s.jumpWarning) warnings.push(`Shot ${s.i + 1} has a jump at ${s.jumpWarning}s, right next to its cut. Set the cut's "start" to ${s.jumpWarning}, or cover it with B-roll.`);
  for (const s of shots) if (s.lipWarning) warnings.push(`Shot ${s.i + 1} shows the person talking, but its "in" or "speed" does not match the voice. Leave both out to keep the lips in sync.`);
  const groups = voice && st.captions.enabled && plan.captions !== false ? buildCaptions(voice.words, shots.filter((s) => s.track !== "bottom"), st, plan) : [];
  for (const o of [...overlays, ...groups]) { o.start = onFrame(o.start); o.end = o.end >= total ? total : onFrame(o.end); }
  const sfx = planSfx(shots.filter((s) => s.track !== "bottom"), overlays, st, plan);
  for (const e of sfx) fs.copyFileSync(e.file, path.join(proj, "assets/sfx", path.basename(e.file)));
  let music = null;
  if (plan.music?.file) {
    const m = path.resolve(path.dirname(planPath), plan.music.file);
    if (!fs.existsSync(m)) die(`Music file not found: ${m}`);
    if (!plan.music.licence) die('Music needs a "licence" note in the plan (where it was licensed from). Trending or third-party tracks cannot be used in ads.');
    music = { name: "music" + path.extname(m), volume: plan.music.volume ?? st.music.volume };
    fs.copyFileSync(m, path.join(proj, "assets", music.name));
  }

  // pacing checks
  const main = shots.filter((s) => s.track !== "bottom");
  const hookCuts = main.filter((s) => s.start > 0 && s.start <= st.pacing.hookWindow).length;
  if (hookCuts < st.pacing.hookCuts) warnings.push(`Hook: only ${hookCuts} cut(s) in the first ${st.pacing.hookWindow}s. Aim for 2 to 3.`);
  for (const s of main) {
    if (s.len > st.pacing.maxShot && s.zoomPlan.type !== "punch") warnings.push(`Shot ${s.i + 1} runs ${s.len}s with no cut-in. Add a punch-in or split it.`);
    if (s.zoomPlan.type === "none" && s.len >= 2.5) warnings.push(`Shot ${s.i + 1} has no zoom for ${s.len}s. Fine if there is movement in the clip itself.`);
  }
  for (const s of main) {
    const R = regions[s.track || "main"], sb = s.subjectBox, b = [sb[0], (R.y + sb[1] * R.h) / H, sb[2], (sb[3] * R.h) / H];
    const y0 = ((s.captionY || st.captions.y) - 70) / H, y1 = ((s.captionY || st.captions.y) + 70) / H;
    const oy = Math.max(0, Math.min(y1, b[1] + b[3]) - Math.max(y0, b[1])) / (y1 - y0), cover = (Math.min(b[1] + b[3], y1) - b[1]) / Math.max(0.01, b[3]);
    s.captionOverSubject = oy > 0.6 && b[1] + b[3] / 2 > y0 - 0.02 && b[1] + b[3] / 2 < y1 + 0.02;
    if (s.captionOverSubject) warnings.push(`Shot ${s.i + 1}: captions sit across the middle of the subject. Re-crop the shot with "focus"/"reframe". Use "captionY" only if that cannot fix it.`);
  }
  for (const g of groups) if (g.end - g.start < MIN_CAPTION - 0.02) warnings.push(`Caption "${g.text}" at ${g.start}s shows for only ${r3(g.end - g.start)}s. Move the cut next to it so it can join its neighbour.`);
  if (total < st.pacing.minLength || total > st.pacing.maxLength) warnings.push(`Length is ${total}s; the usual range is ${st.pacing.minLength} to ${st.pacing.maxLength}s.`);
  if (!plan.hook?.text) warnings.push("No hook text on frame 0.");

  const ctx = { plan, st, shots, groups, overlays, sfx, voice, music, total, regions };
  fs.writeFileSync(path.join(proj, "index.html"), buildHtml(ctx));
  fs.writeFileSync(path.join(proj, "hyperframes.json"), JSON.stringify({ $schema: "https://hyperframes.heygen.com/schema/hyperframes.json", registry: "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry", paths: { blocks: "compositions", components: "compositions/components", assets: "assets" }, media: { autoProxy: true } }, null, 2));
  fs.writeFileSync(path.join(proj, "package.json"), JSON.stringify({ name: title, private: true, type: "module", scripts: { dev: "npx --yes hyperframes@0.9.77 preview", check: "npx --yes hyperframes@0.9.77 check", render: "npx --yes hyperframes@0.9.77 render" } }, null, 2));
  fs.writeFileSync(path.join(proj, "meta.json"), JSON.stringify({ id: title, name: plan.title || title }, null, 2));
  if (groups.length) fs.writeFileSync(path.join(out, title + ".srt"), srt(groups));

  const edl = {
    title, duration: total, canvas: st.canvas,
    shots: shots.map((s) => ({ n: s.i + 1, track: s.track || "main", start: s.start, end: s.end, len: s.len, clip: s.src, in: s.in || 0, speed: s.speed, reframe: s.reframe, focus: s.focus, zoom: s.zoomPlan, highlight: s.highlight || null, label: s.label || null })),
    captions: groups.map((g) => ({ start: g.start, end: g.end, text: g.text, y: g.y })),
    text: overlays.map((o) => ({ kind: o.kind, start: o.start, end: o.end, text: o.text, y: o.y })),
    sfx: sfx.map((e) => ({ at: e.t, kind: e.kind, id: e.id, starts: e.start })),
    warnings,
  };
  fs.writeFileSync(path.join(out, "edit.json"), JSON.stringify(edl, null, 2));

  const lint = sh("npx", [...HF, "lint", "--json"], { cwd: proj, allowFail: true });
  let lintErrors = [];
  try { const j = JSON.parse(lint.stdout.slice(lint.stdout.indexOf("{"))); lintErrors = (j.findings || j.results || j.errors || []).filter((f) => (f.severity || f.level) === "error"); } catch { /* lint output not JSON */ }
  if (lintErrors.length) die("The composition failed its checks:\n" + lintErrors.map((e) => ` - ${e.rule || e.code}: ${e.message}`).join("\n"));

  if (args.includes("--no-render")) { log("plan built, not rendered: " + proj); printSummary(edl, out, null); return; }

  const master = (raw, final) => {
    ff(["-i", raw, "-c:v", "copy", "-af", `loudnorm=I=${st.loudness.lufs}:TP=${st.loudness.truePeak}:LRA=11,aresample=48000`, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final]);
    fs.unlinkSync(raw);
  };
  const render = (name) => {
    const raw = path.join(out, "_raw.mp4");
    const r = sh("npx", [...HF, "render", "--quality", st.render.quality, "-o", raw], { cwd: proj, allowFail: true });
    if (r.status !== 0 || !fs.existsSync(raw)) die("Render failed:\n" + (r.stdout + r.stderr).slice(-1500));
    const final = path.join(out, name); master(raw, final); return final;
  };
  log("rendering…");
  const t0 = Date.now();
  const final = render(title + ".mp4");
  if (st.render.clean && groups.length) {
    fs.writeFileSync(path.join(proj, "index.html"), buildHtml({ ...ctx, hideCaptions: true }));
    render(title + "_no-captions.mp4");
    fs.writeFileSync(path.join(proj, "index.html"), buildHtml(ctx));
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  const qc = cmdQc([final, "--quiet"], { st, edl, out });
  printSummary(edl, out, { final, secs, qc });
}
function printSummary(edl, out, r) {
  const lines = [`\n${edl.title} · ${edl.duration}s · ${edl.shots.length} shots · ${edl.captions.length} caption groups · ${edl.sfx.length} sound effects`];
  if (r) {
    lines.push(`video:   ${r.final}`, `render:  ${r.secs}s · loudness ${r.qc.lufs} LUFS, peak ${r.qc.peak} dBFS · ${r.qc.duration}s ${r.qc.width}x${r.qc.height} @ ${r.qc.fps}fps`);
    lines.push(`look at: ${r.qc.sheets.join("\n         ")}`);
  }
  lines.push(`folder:  ${out}`);
  if (edl.warnings.length) lines.push("warnings:", ...edl.warnings.map((w) => "  - " + w)); else lines.push("warnings: none");
  console.log(lines.join("\n"));
}

// ---------- qc ----------
function cmdQc(args, ctx) {
  const video = path.resolve(args.find((a) => !a.startsWith("--")) || die("Usage: ve qc <video.mp4>"));
  const st = ctx?.st || readJSON(path.join(ROOT, "styles/native-tiktok.json"));
  const p = probe(video) || die("Not a video: " + video);
  const out = path.join(path.dirname(video), "qc"); fs.mkdirSync(out, { recursive: true });
  let times = [];
  if (ctx?.edl) {
    for (const s of ctx.edl.shots.filter((x) => x.track === "main")) { times.push(s.start + Math.min(0.12, s.len / 3)); if (s.len > 1.2) times.push(s.start + s.len * 0.62); if (s.zoom?.type === "punch") times.push(s.zoom.at + 0.05); }
    times = [...new Set(times.map((t) => r3(t)))].sort((a, b) => a - b);
    times[0] = 0;
  } else for (let t = 0; t < p.dur; t += Math.max(0.75, p.dur / 24)) times.push(r3(t));
  const sheets = [];
  for (let i = 0; i < times.length; i += 12) {
    const f = path.join(out, `contact-${sheets.length + 1}.jpg`);
    contactSheet(video, times.slice(i, i + 12), f, st); sheets.push(f);
  }
  const l = loudness(video);
  const rep = { video, duration: r3(p.dur), width: p.w, height: p.h, fps: r3(p.fps), hasAudio: p.hasAudio, ...l, frameTimes: times, sheets };
  fs.writeFileSync(path.join(out, "qc.json"), JSON.stringify(rep, null, 2));
  if (!args.includes("--quiet")) console.log(JSON.stringify(rep, null, 2));
  return rep;
}

// ---------- index a footage folder ----------
function cmdIndex(args) {
  const folder = path.resolve(args.find((a) => !a.startsWith("--")) || die("Usage: ve index <footage folder>"));
  if (!fs.existsSync(folder)) die(`Folder not found: ${folder}`);
  checkClip(path.join(folder, "x"), "folder");
  const outDir = path.resolve(process.env.VE_INDEX || "ve-index"); fs.mkdirSync(path.join(outDir, "thumbs"), { recursive: true });
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name.startsWith(".") || e.name.startsWith("_") || ["renders", "ve-index", "node_modules"].includes(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(mp4|mov|m4v|webm|mkv)$/i.test(e.name)) files.push(p); } };
  walk(folder);
  const items = [];
  for (const f of files) {
    const p = probe(f); if (!p?.video) continue;
    const key = hash([f, fs.statSync(f).size]);
    const frames = [0.15, 0.5, 0.85].map((q, i) => { const o = path.join(outDir, "thumbs", `${key}_${i}.jpg`); if (!fs.existsSync(o)) ff(["-ss", String(r3(p.dur * q)), "-i", f, "-frames:v", "1", "-vf", "scale=-2:480", o]); return o; });
    const det = detect(frames, true);
    const labels = {}; det.forEach((d) => (d.labels || []).forEach((l) => { labels[l.id] = Math.max(labels[l.id] || 0, l.conf); }));
    const foc = focusOf(det[1]);
    // scene changes inside the clip (long takes with several shots)
    const sc = sh("ffmpeg", ["-hide_banner", "-i", f, "-vf", "scale=320:-2,select='gt(scene,0.35)',showinfo", "-an", "-f", "null", "-"], { allowFail: true });
    const cuts = [...(sc.stderr || "").matchAll(/pts_time:([\d.]+)/g)].map((m) => r3(parseFloat(m[1])));
    items.push({
      file: f, name: path.basename(f), words: path.basename(f, path.extname(f)).replace(/[_\-]+/g, " "), folder: path.relative(folder, path.dirname(f)) || ".",
      duration: r3(p.dur), width: p.w, height: p.h, fps: r3(p.fps), orientation: p.h > p.w ? "vertical" : p.h === p.w ? "square" : "landscape", hasAudio: p.hasAudio,
      faces: Math.max(...det.map((d) => (d.faces || []).length)), people: Math.max(...det.map((d) => (d.humans || []).length)),
      subject: foc.kind, focus: [r3(foc.x), r3(foc.y)], labels: Object.entries(labels).sort((a, b) => b[1] - a[1]).slice(0, 10).map((x) => x[0]), cuts, thumbs: frames,
      description: null, shot_type: null,
    });
  }
  const idxP = path.join(outDir, "index.json");
  if (fs.existsSync(idxP)) { const old = Object.fromEntries(readJSON(idxP).clips.map((c) => [c.file, c])); for (const it of items) if (old[it.file]) { it.description = old[it.file].description; it.shot_type = old[it.file].shot_type; } }
  fs.writeFileSync(idxP, JSON.stringify({ folder, made: new Date().toISOString(), clips: items }, null, 2));
  const sheet = sh(PY, [path.join(TOOLS, "sheet.py"), idxP, path.join(outDir, "index.jpg")], { allowFail: true });
  console.log(`${items.length} clips indexed\n${idxP}\n${(sheet.stdout || "").trim()}`);
}

function cmdSfx(args) {
  if (!haveSfxKit()) die("Sound kit not installed. Run setup.sh.");
  const q = args.join(" ").toLowerCase(); sfxMeta("x");
  const hits = Object.values(SFX).filter((s) => !q || [s.id, s.category, s.description, ...(s.tags || []), ...(s.use_for || [])].join(" ").toLowerCase().includes(q)).slice(0, 40);
  for (const s of hits) console.log(`${s.id.padEnd(32)} ${String(s.duration).padEnd(6)} ${s.category.padEnd(20)} ${s.description}`);
}

const [cmd, ...rest] = process.argv.slice(2);
const cmds = { build: cmdBuild, qc: cmdQc, index: cmdIndex, sfx: cmdSfx };
if (!cmds[cmd]) {
  console.log(`ve: short-form video editor
  ve build <plan.json> [--draft] [--no-render]   render a finished 9:16 video from an edit plan
  ve index <footage folder>                      find out what is in your clips (writes ./ve-index)
  ve qc <video.mp4>                              contact sheets with the safe box, loudness
  ve sfx <word>                                  search the sound-effect kit`);
  process.exit(cmd && !["help", "--help", "-h"].includes(cmd) ? 1 : 0);
}
cmds[cmd](rest);

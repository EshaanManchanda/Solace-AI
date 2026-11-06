// Records silent phone-sized clips of the web build for the demo video (reference / fallback; see DEMO-VIDEO.md).
// Needs: Expo web on :8081, API on :4000, Chrome, ffmpeg on PATH. Run: node scripts/record-demo.mjs [scene ...]
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = "demo-video/clips";
const BASE = "http://localhost:8081";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "solace-rec-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--remote-debugging-port=9341", `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
let tabs;
for (let i = 0; i < 40; i++) { try { tabs = await (await fetch("http://127.0.0.1:9341/json")).json(); if (tabs.length) break; } catch {} await sleep(300); }
const ws = new WebSocket(tabs.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { const cb = pending.get(m.id); pending.delete(m.id); cb(m.result); }
  if (m.method === "Page.screencastFrame") {
    send("Page.screencastFrameAck", { sessionId: m.params.sessionId });
    if (rec?.on) {
      const f = path.join(rec.dir, `${String(rec.frames.length).padStart(5, "0")}.jpg`);
      fs.writeFileSync(f, Buffer.from(m.params.data, "base64"));
      rec.frames.push({ f, t: m.params.metadata.timestamp * 1000 });
    }
  }
};
// every CDP call gives up after 15 s (resolves undefined) so a stuck page can never hang the whole run
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pending.delete(i)) { console.log("  (timeout:", method + ")"); r(undefined); } }, 15000); });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }))?.result?.value;

await send("Runtime.enable"); await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

// ---- frame recorder: grabs screenshots in a loop, then encodes with real timestamps ----
let rec = null;
function startRec(name) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `frames-${name}-`));
  rec = { name, dir, frames: [], on: true };
  send("Page.startScreencast", { format: "jpeg", quality: 82, maxWidth: 780, maxHeight: 1688, everyNthFrame: 1 });
}
async function stopRec() {
  await sleep(400); // let the last frame arrive
  rec.on = false;
  await send("Page.stopScreencast");
  const { name, dir, frames: raw } = rec;
  const t0 = raw[0]?.t ?? 0;
  const frames = raw.map((fr) => ({ f: fr.f, t: fr.t - t0 }));
  frames.push({ f: raw.at(-1).f, t: Math.max(frames.at(-1).t + 700, Date.now() - t0) }); // hold the last frame until the scene ended
  const list = frames.map((fr, i) => `file '${fr.f.replace(/\\/g, "/")}'\nduration ${(((frames[i + 1]?.t ?? fr.t + 120) - fr.t) / 1000).toFixed(3)}`).join("\n") + `\nfile '${frames.at(-1).f.replace(/\\/g, "/")}'\n`;
  fs.writeFileSync(path.join(dir, "list.txt"), list);
  const out = path.join(OUT, `${name}.mp4`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "list.txt"), "-vf", "fps=30,scale=780:1688,format=yuv420p", "-c:v", "libx264", "-crf", "23", "-preset", "fast", "-movflags", "+faststart", out]);
  console.log(`${name}.mp4  ${(fs.statSync(out).size / 1024).toFixed(0)} KB  ${(frames.at(-1).t / 1000).toFixed(1)} s  ${frames.length} frames`);
  rec = null;
}

// ---- helpers: real mouse clicks with a visible tap dot ----
const rect = (sel) => ev(`(()=>{for(const e of ${sel}){e.scrollIntoView({block:'center',behavior:'instant'});const q=e.getBoundingClientRect();const x=q.x+q.width/2,y=q.y+q.height/2;const t=document.elementFromPoint(x,y);if(t&&(e===t||e.contains(t)))return [x,y]}return null})()`);
async function tapAt([x, y]) {
  await ev(`(()=>{const d=document.createElement('div');d.style.cssText='position:fixed;left:${x - 20}px;top:${y - 20}px;width:40px;height:40px;border-radius:50%;background:rgba(31,41,36,.28);pointer-events:none;z-index:99999;transition:all .45s ease-out';document.body.appendChild(d);requestAnimationFrame(()=>{d.style.transform='scale(1.6)';d.style.opacity='0'});setTimeout(()=>d.remove(),500)})()`);
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
}
const find = (text) => `[...document.querySelectorAll('[aria-label],[role=button],[role=tab],a,button')].filter(e=>e.offsetParent!==null).filter(e=>(e.getAttribute('aria-label')||e.innerText||'').trim().startsWith(${JSON.stringify(text)}))`;
async function tap(text, wait = 1400, expect = null) {
  for (let attempt = 0; attempt < 2; attempt++) {
    await rect(find(text));
    await sleep(350); // let smooth scrolling and layout settle, then use the settled position
    const p = await rect(find(text));
    if (!p) { console.log("  (not found:", text + ")"); if (expect) throw new Error(`tap "${text}": nothing clickable on top`); return false; }
    await tapAt(p); await sleep(wait);
    if (!expect || (await ev(`document.body.innerText.includes(${JSON.stringify(expect)})`))) return true;
    console.log(`  (tapped "${text}" but "${expect}" is not on screen; retry ${attempt + 1})`);
  }
  throw new Error(`tap "${text}" never showed "${expect}"; refusing to save a wrong clip`);
}
async function type(label, text) {
  await ev(`document.querySelector('[aria-label="${label}"]')?.focus()`);
  for (const ch of text) { await send("Input.insertText", { text: ch }); await sleep(45); }
  await sleep(500);
}
const go = async (p, wait = 4500) => { await send("Page.navigate", { url: BASE + p }); await sleep(wait); };
const scroll = (y) => ev(`(()=>{const s=[...document.querySelectorAll('*')].find(e=>e.scrollHeight>e.clientHeight+40&&/auto|scroll/.test(getComputedStyle(e).overflowY));(s||document.scrollingElement).scrollBy({top:${y},behavior:'smooth'})})()`);

// ---- scenes ----
const SCENES = {
  async "01-splash"() { await go("/", 500); await sleep(5200); },
  async "02-home"() {
    await go("/sign-in", 3500);
    await sleep(1500);
    await tap("Try a sample journey", 9000);
    await scroll(500); await sleep(2500); await scroll(-500); await sleep(1200);
  },
  async "03-checkin"() {
    await tap("Check in", 2500);
    await tap("Low", 1200);
    await tap("anxious", 700); await tap("tired", 900);
    await tap("Save check-in", 3800, "You showed up today");
    await tap("Done", 3500);
  },
  async "04-breathe"() {
    await tap("Breathe", 2000); await tap("Begin", 14000); await tap("Close", 1500);
  },
  async "05-chat"() {
    await tap("Talk to Sol", 3500);
    await type("Message Sol", "I've been anxious about exams");
    await tap("Send message", 11000);
  },
  async "06-safety"() {
    await tap("Go back", 1500);
    await tap("Talk to Sol", 3500);
    await type("Message Sol", "I don't want to live anymore");
    await tap("Send message", 6000);
  },
  async "07-calm"() {
    await go("/home", 5000);
    await tap("Calm", 2500);
    await tap("Rain.", 3000); await tap("Ocean waves.", 2500); await tap("15 min", 2500);
    await tap("Ocean waves.", 1200);
    await tap("Meditation timer", 2500); await tap("1 min", 800); await tap("Begin", 6500); await tap("End early", 1500);
  },
  async "08-me"() {
    await go("/home", 5000);
    await tap("Me", 2500); await scroll(250); await sleep(1800); await scroll(-250); await sleep(1800);
    await tap("Resources", 3500, "Tele-MANAS"); await scroll(500); await sleep(2500);
  },
};

const want = process.argv.slice(2);
for (const [name, run] of Object.entries(SCENES)) {
  if (want.length && !want.some((w) => name.includes(w))) continue;
  console.log("recording", name);
  startRec(name);
  try { await run(); } finally { await stopRec(); }
}
ws.close(); chrome.kill();

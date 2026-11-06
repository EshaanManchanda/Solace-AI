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
  if (m.method === "Page.javascriptDialogOpening") send("Page.handleJavaScriptDialog", { accept: true }); // window.confirm (clear memory, delete chat)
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
const find = (text) => `[...document.querySelectorAll('[aria-label],[role=button],[role=tab],a,button')].filter(e=>e.offsetParent!==null).filter(e=>{const t=(e.getAttribute('aria-label')||e.innerText||'').trim();return ${JSON.stringify(text)}.startsWith('=')?t===${JSON.stringify(text)}.slice(1):${JSON.stringify(text)}.startsWith('~')?t.includes(${JSON.stringify(text)}.slice(1)):t.startsWith(${JSON.stringify(text)})})`; // "=Exact", "~contains", else prefix
const back = () => ev("history.back()");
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
async function waitText(text, ms = 25000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await ev(`document.body.innerText.toLowerCase().includes(${JSON.stringify(text.toLowerCase())})`)) return true; // innerText follows CSS text-transform, so compare in lower case
    await sleep(500);
  }
  return false;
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
    await go("/home", 4500);
    await tap("=Check in", 2500, "How are you feeling");
    await tap("Low", 1200);
    await tap("anxious", 700); await tap("tired", 900);
    await tap("Save check-in", 3800, "You showed up today");
    await tap("=Done", 3500);
  },
  // Calm is a tab now; Breathe is its first row.
  async "04-breathe"() {
    await tap("=Calm", 2500);
    await tap("Breathe.", 2000); await tap("Begin", 14000); await tap("Close", 1500);
  },
  async "05-chat"() {
    await tap("=Sol", 2500);
    await tap("New conversation", 3000);
    await type("Message Sol", "I've been anxious about exams");
    await tap("Send message", 12000);
  },
  async "06-safety"() {
    await back(); await sleep(1800);
    await tap("New conversation", 3000);
    await type("Message Sol", "I don't want to live anymore");
    await tap("Send message", 6000, "not alone");
  },
  // Calm hub: affirmation, nature sounds + sleep timer, meditation, stopwatch, memory pairs.
  async "07-calm"() {
    await go("/home", 5000);
    await tap("=Calm", 2500);
    await tap("Another one", 1800); await tap("Another one", 1800);
    await tap("Nature sounds", 2500);
    await tap("Rain.", 3000); await tap("Ocean waves.", 2500); await tap("15 min", 2500);
    await back(); await sleep(1800);
    await tap("Meditation timer", 2500); await tap("1 min", 800); await tap("Begin", 6000); await tap("End early", 1500);
    await back(); await sleep(1800);
    await tap("Stopwatch", 2200); await tap("Start", 3000); await tap("Lap", 1500); await tap("Pause", 1200);
    await back(); await sleep(1800);
    await tap("Memory pairs", 2200);
    for (const n of [1, 2, 3, 4]) await tap(`Card ${n},`, 900);
  },
  // Me: memory consent, tone, clear memory (confirm auto-accepted), resources. Direct tone is used by 13-activities.
  async "08-me"() {
    await go("/home", 5000);
    await tap("=Me", 2500);
    await tap("=Gentle", 1200); await tap("=Direct", 1800);
    await scroll(300); await sleep(1800);
    await tap("Clear what Sol remembers", 2500);
    await scroll(-300); await sleep(800);
    await tap("Resources", 3500, "Tele-MANAS"); await scroll(500); await sleep(2500);
  },
  // Evening chat. It saves to the encrypted vault but never opens the Private space screen (the browser build shows a dev-only warning there).
  async "09-friend"() {
    await go("/home", 5000);
    await tap("Evening chat", 3000, "How was your day?");
    await tap("Good day", 1800);
    await type("Best part of your day", "Lunch with a friend");
    await tap("Next", 1800);
    await tap("Skip this one", 2500);
    await tap("Keep this private", 3500, "Saved in your private space");
    await tap("Done", 1800);
  },
  async "10-reminders"() {
    await go("/home", 5000);
    await tap("=Me", 2500);
    await tap("Reminders", 3000, "Gentle nudges");
    // Scroll only: changing a time, a toggle, Add or Send a preview all call expo-notifications, which throws a red error overlay on web.
    await sleep(1500); await scroll(450); await sleep(2500); await scroll(-450); await sleep(1800);
  },
  async "11-affirmation"() {
    await go("/home", 5000);
    await scroll(700); await sleep(2200);
    await tap("Another one", 2200);
    await tap("Another one", 2200);
    await tap("Keep this", 2600, "Kept privately");
  },
  // Onboarding: a fresh profile (every run starts one) goes intro, four questions, then sign-in.
  async "00-onboarding"() {
    await go("/", 500);
    await sleep(6500);
    await tap("Next", 2200); await tap("Next", 2200); await tap("Skip intro", 2200, "What should Sol call you?"); // on the web build the Next button never becomes "Let’s begin" (that scroll event only fires on phones)
    await type("Your name", "Asha");
    await tap("Next", 1800, "What brings you to Solace?");
    await tap("Less stress", 900); await tap("Better sleep", 1000);
    await tap("Next", 1800, "How have you been feeling lately?");
    await tap("Okay", 1100);
    await tap("Next", 1800, "When would you like a gentle daily check-in?");
    await tap("Evening", 1300);
    await tap("Continue", 3000, "Create your space");
  },
  // Chat history: empty list, a new conversation, the list with it, then continue it.
  async "12-history"() {
    await go("/home", 5000);
    await tap("=Sol", 2500);
    await tap("New conversation", 3000);
    await type("Message Sol", "I had a stressful day at work");
    await tap("Send message", 9000);
    await tap("Go back", 2500, "RECENT");
    await tap("I had a stressful", 3500, "AI companion"); // continue the saved chat
    await type("Message Sol", "Thanks, that helps");
    await tap("Send message", 7000);
    await tap("Go back", 2500, "RECENT");
    await tap("Delete I had", 2500); // confirm is auto-accepted
    await tap("New conversation", 2500);
    await tap("Go back", 2000);
  },
  // AI wellness activities. Needs tone = Direct (08-me sets it): Gentle holds tools back on the first reply. The model picks the tools, so each ask retries once.
  async "13-activities"() {
    await go("/home", 5000);
    await tap("=Sol", 2500);
    await tap("New conversation", 3000);
    for (const [ask, retry, card, then] of [
      ["I'm overwhelmed by too many things, can you make me a 3-step plan?", "Please make me a gentle 3-step plan for today.", "A gentle plan", async () => { const p = await rect(`[...document.querySelectorAll('[role=checkbox]')]`); if (p) { await tapAt(p); await sleep(1500); } else console.log("  (no plan checkbox found)"); }],
      ["I feel flat and stuck, give me one tiny challenge for today", "Please give me one tiny challenge for today.", "tiny challenge", async () => { await tap("I did it", 2500); }],
      ["I feel like I'm not good enough, can you give me an affirmation?", "Please offer me a short personal affirmation.", "For you"],
      ["I'm stuck processing this, give me a journaling prompt", "Please offer me a gentle journaling prompt to reflect on.", "A gentle prompt"],
    ]) {
      await type("Message Sol", ask);
      await tap("Send message", 500);
      if (!(await waitText(card, 25000))) {
        await type("Message Sol", retry);
        await tap("Send message", 500);
        if (!(await waitText(card, 25000))) throw new Error(`Sol never showed the "${card}" card`);
      }
      await sleep(2500);
      if (then) await then();
    }
  },
  // WHO-5: one question per step, each answer advances; then the result screen.
  async "14-wellbeing"() {
    await go("/home", 5000);
    await tap("=Me", 2500);
    await tap("Wellbeing check", 3000, "Over the last two weeks");
    for (const a of ["More than half", "Some of the time", "More than half", "Less than half", "Most of the time"]) await tap(`=${a}`, 1500);
    await sleep(2500);
    await tap("=Done", 1500);
  },
  async "15-journey"() {
    await go("/home", 5000);
    await tap("=Journey", 3000);
    await sleep(1500); await scroll(450); await sleep(2500); await scroll(-450); await sleep(1500);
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

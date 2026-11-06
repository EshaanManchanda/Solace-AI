// Writes index.html, compositions/captions.html and the three beat scenes from the timing below. Run: node build-index.mjs
// The voice lines set the clock (durations from ffprobe on assets/voice/raw/NN.wav). Beats 4 to 6 are inserted after the streak,
// so everything from the secret scene onward is shifted by SH seconds (the orb timeline reads SH too).
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const probe = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const vd = (n) => probe(`assets/voice/raw/0${n}.wav`);

// the three inserted beats: [scene id, voice line, label, clips {src, from, share, y0}]
const BEATS = [
  ["s02a-talk", 4, "TALK TO SOL", [{ src: "05-chat", from: 14.8, share: 1, y0: 90 }]],
  ["s02b-suggest", 5, "SOL SUGGESTS", [{ src: "05-chat", from: 22.5, share: 0.34, y0: 600 }, { src: "13-activities", from: 29.5, share: 0.33, y0: 570 }, { src: "13-activities", from: 17.5, share: 0.33, y0: 300 }]],
  ["s02c-more", 6, "HISTORY AND REMINDERS", [{ src: "12-history", from: 23.5, share: 0.45, y0: 0 }, { src: "10-reminders", from: 9.5, share: 0.55, y0: 140 }]],
];
let t = 10.4;
const beats = BEATS.map(([id, n, label, clips]) => {
  const d = +(vd(n) + 0.25 + 0.45).toFixed(2);
  const o = { id, n, label, clips, start: +t.toFixed(2), dur: d, line: +(t + 0.25).toFixed(2), vdur: vd(n) };
  t += d;
  return o;
});
const SH = +(t - 10.3).toFixed(2); // the secret scene used to start at 10.3
const sh = (x) => +(x + SH).toFixed(2);
const DUR = +(24.1 + SH).toFixed(2);
const SCENES = [
  { id: "orb", start: 0, dur: DUR, z: 1 },
  { id: "s01-mood", start: 0, dur: 6.9, z: 2 },
  { id: "s02-streak", start: 6.4, dur: 4.05, z: 2 },
  ...beats.map((x) => ({ id: x.id, start: x.start, dur: x.dur, z: 2 })),
  { id: "s03-secret", start: sh(10.3), dur: 7.9, z: 2 },
  { id: "s04-end", start: sh(17.9), dur: 6.2, z: 2 },
];
const VOICE = [[1, 0.35, vd(1)], [2, 2.75, vd(2)], [3, 6.75, vd(3)], ...beats.map((x) => [x.n, x.line, x.vdur]), [7, sh(10.55), vd(7)], [8, sh(14.45), vd(8)], [9, sh(18.2), vd(9)]];

// [file, start, volume, playbackRate]. Each hit lands one frame after its picture.
const SFX = [];
const add = (f, t, v = 0.5, r = 1) => SFX.push([f, +(t + 0.03).toFixed(2), v, r]);
add("pop", 0.75, 0.55); add("pop", 3.9, 0.5); add("pop2", 4.55, 0.5); add("pop2", 5.2, 0.5); add("pop3", 5.85, 0.55);
for (const t0 of [2.4, 6.4, ...beats.map((x) => x.start), sh(10.3), sh(17.9)]) SFX.push(["whoosh", +(t0 - 0.22).toFixed(2), 0.3, 1]); // scene and orb moves; whoosh peaks late in its file
for (let k = 0; k < 7; k++) add("tock", 7.2 + 0.4 * k, 0.55, 1 + k * 0.06);
add("pop3", 9.6, 0.5);
beats.forEach((x, i) => add(["pop", "pop2", "pop3"][i], x.start + 0.5, 0.45)); // each beat's label lands
[10.9, 11.05, 11.2, 11.35, 11.5, 11.65, 12.0, 12.15, 12.3, 12.45, 12.6, 12.95].forEach((t0, i) => add("key", sh(t0), 0.4, [0.92, 1, 1.08][i % 3]));
add("lock", sh(14.9), 0.8);
SFX.push(["riser", sh(17.0), 0.5, 1]);
add("sparkle", sh(18.42), 0.45);

// captions: the first three lines are hand-timed; beats are split by sentence; the secret and lock lines are shifted
const auto = (x) => {
  const ss = `${fs.readFileSync("SCRIPT.md", "utf8")}`.match(new RegExp("## Line " + x.n + "[^\\n]*\\n\\n    (.*)"))[1].match(/[^.?!]+[.?!]/g).map((q) => q.trim());
  const tot = ss.reduce((a, q) => a + q.length, 0);
  let used = 0;
  return ss.map((q) => { const a = x.line + 0.1 + (used / tot) * (x.vdur - 0.15), c = x.line + 0.1 + ((used + q.length) / tot) * (x.vdur - 0.15); used += q.length; return [q, +a.toFixed(2), +c.toFixed(2)]; });
};
const CAPS = [
  ["Some days are heavy.", 0.43, 1.95],
  ["This is Sol,", 2.78, 3.9],
  ["a little orb that feels what you feel.", 3.9, 6.2],
  ["Check in every day,", 6.78, 8.0],
  ["and your streak keeps growing.", 8.0, 10.0],
  ...beats.flatMap(auto),
  ["And the things you can’t tell anyone?", sh(10.58), sh(12.8)],
  ["Write them here.", sh(12.8), sh(13.95)],
  ["They’re encrypted,", sh(14.48), sh(15.8)],
  ["and they never leave your phone.", sh(15.8), sh(17.5)],
]; // the last spoken line is on the end card itself, so it has no caption

// ---------- the three beat scenes: the orb up top, the real app in a phone frame ----------
const SRC_W = 752, SRC_H = Math.round(752 * 1688 / 780);
for (const x of beats) {
  const vids = x.clips.map((c, j) => {
    const slot = +(x.dur * c.share).toFixed(2);
    const at = +(x.dur * x.clips.slice(0, j).reduce((a, q) => a + q.share, 0)).toFixed(2);
    const len = probe(`assets/clips/${c.src}.mp4`);
    if (c.from + slot > len + 0.05) console.log(`WARN ${x.id}: ${c.src} needs ${(c.from + slot).toFixed(1)}s, has ${len.toFixed(1)}s`);
    return { ...c, slot, at, id: `${x.id}-v${j}` };
  });
  fs.writeFileSync(`compositions/${x.id}.html`, `<template>
  <style>
    @font-face { font-family: "Fraunces"; src: url("assets/fonts/fraunces-600.ttf"); font-weight: 600; }
    #root { position: absolute; inset: 0; }
    .blbl { position: absolute; left: 90px; top: 100px; font: 800 34px/40px Inter, sans-serif; letter-spacing: 0.18em; color: #2F5641; }
    .ph { position: absolute; left: 150px; top: 380px; width: 780px; height: 840px; border: 14px solid #1F2924; border-radius: 56px; box-sizing: border-box; overflow: hidden; background: #FBF7F2; box-shadow: 0 30px 60px rgba(31,41,36,0.22); }
    .scr { position: absolute; left: 0; width: ${SRC_W}px; height: ${SRC_H}px; }
  </style>
  <div id="root" data-composition-id="${x.id}" data-width="1080" data-height="1920">
    <div class="blbl" id="${x.id}-lbl">${x.label}</div>
    <div class="ph" id="${x.id}-ph" data-layout-allow-overflow>
${vids.map((v) => `      <video id="${v.id}" class="clip scr" src="assets/clips/${v.src}.mp4" data-start="${v.at}" data-duration="${v.slot}" data-media-start="${v.from}" data-track-index="1" style="top: -${v.y0}px" muted playsinline></video>`).join("\n")}
    </div>
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    const seen = new Set();
    const ft = (sel, from, to, at) => { const first = !seen.has(sel); seen.add(sel); return tl.fromTo(sel, from, first ? to : { ...to, immediateRender: false }, at); };
    ft("#${x.id}-lbl", { opacity: 0, y: 14, filter: "blur(8px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }, 0.2);
    ft("#${x.id}-ph", { opacity: 0, y: 60, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "expo.out" }, 0.15);
${vids.map((v) => `    ft("#${v.id}", { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "power2.out" }, ${v.at});`).join("\n")}
    ft("#${x.id}-lbl,#${x.id}-ph", { opacity: 1 }, { opacity: 0, duration: 0.22, ease: "power1.in" }, ${(x.dur - 0.26).toFixed(2)});
    window.__timelines["${x.id}"] = tl;
  </script>
</template>
`);
}

// ---------- the orb reads SH ----------
let orb = fs.readFileSync("compositions/orb.html", "utf8");
orb = orb.replace(/const SH = [0-9.]+;/, `const SH = ${SH};`);
fs.writeFileSync("compositions/orb.html", orb);
console.log(`SH=${SH}s  total ${DUR}s  beats: ${beats.map((x) => x.id + "@" + x.start + "+" + x.dur).join(", ")}`);

const hosts = SCENES.map((s) =>
  `      <div id="${s.id}" class="clip" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${s.start}" data-duration="${s.dur}" data-track-index="${s.z}" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:${s.z}"></div>`,
).join("\n");
const voices = VOICE.map(([n, s, d]) => `      <audio id="vo-${n}" class="clip" src="assets/voice/raw/0${n}.wav" data-start="${s}" data-duration="${d}" data-track-index="10" data-volume="1"></audio>`).join("\n");
const sfx = SFX.map(([f, s, v, r], i) => {
  const ext = f === "whoosh" ? "wav" : "wav";
  return `      <audio id="sfx-${i}-${f}" class="clip" src="assets/sfx/${f}.${ext}" data-start="${s}" data-duration="${f === "riser" ? 1.3 : f === "sparkle" ? 1.5 : f === "lock" ? 0.5 : f === "thud" ? 0.35 : f === "whoosh" ? 0.57 : f === "key" ? 0.05 : f === "tock" ? 0.09 : 0.11}" data-track-index="${11 + (i % 7)}" data-volume="${v}"${r !== 1 ? ` data-playback-rate="${r}"` : ""}></audio>`;
}).join("\n");

const index = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root { --ground: #FBF7F2; --ink: #1F2924; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: var(--ground); }
      #ground { position: absolute; inset: 0; background: var(--ground); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${DUR}" data-width="1080" data-height="1920">
      <div id="ground"></div>
${hosts}
      <div id="captions" class="clip" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${DUR}" data-track-index="5" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:5"></div>
${voices}
      <audio id="bgm" class="clip" src="assets/bgm/elevate.mp3" data-start="0" data-duration="${DUR}" data-track-index="19" data-volume="0.14" data-fade-out="1.5"></audio>
${sfx}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;
fs.writeFileSync("index.html", index);

const pills = CAPS.map((c, i) => `    <div class="cap" id="cap-${i}"><span class="pill">${c[0]}</span></div>`).join("\n");
const js = CAPS.map((c, i) => `    tl.fromTo("#cap-${i}", { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.12, ease: "power3.out" }, ${c[1].toFixed(2)});\n    tl.fromTo("#cap-${i}", { opacity: 1 }, { opacity: 0, duration: 0.1, ease: "power1.in", immediateRender: false }, ${(c[2] - 0.1).toFixed(2)});`).join("\n");
fs.writeFileSync(
  "compositions/captions.html",
  `<template>
  <style>
    #root { position: absolute; inset: 0; }
    .cap { position: absolute; left: 70px; top: 1240px; width: 940px; text-align: center; opacity: 0; }
    .pill { display: inline-block; max-width: 940px; padding: 14px 30px 16px; border-radius: 22px; background: #ffffff; box-shadow: 0 10px 28px rgba(31, 41, 36, 0.16); font-family: Inter, sans-serif; font-weight: 900; font-size: 58px; line-height: 1.12; letter-spacing: -0.01em; color: #1F2924; }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
${pills}
  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
${js}
    window.__timelines["captions"] = tl;
  </script>
</template>
`,
);
console.log("wrote index.html with", SFX.length, "sound effects and", CAPS.length, "captions");

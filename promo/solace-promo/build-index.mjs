// Writes index.html and compositions/captions.html from the timing tables below. Run: node build-index.mjs
// All times are absolute seconds. The voice lines set the clock (durations from ffprobe on assets/voice/raw/NN.wav).
import fs from "node:fs";

const DUR = 24.1;
const SCENES = [
  { id: "orb", start: 0, dur: DUR, z: 1 },
  { id: "s01-mood", start: 0, dur: 6.9, z: 2 },
  { id: "s02-streak", start: 6.4, dur: 4.05, z: 2 },
  { id: "s03-secret", start: 10.3, dur: 7.9, z: 2 },
  { id: "s04-end", start: 17.9, dur: 6.2, z: 2 },
];
const VOICE = [[1, 0.35, 1.68], [2, 2.75, 3.48], [3, 6.75, 3.28], [4, 10.55, 3.36], [5, 14.45, 3.0], [6, 18.2, 3.4]];
// [file, start, volume, playbackRate]. Each hit lands one frame after its picture.
const SFX = [];
const add = (f, t, v = 0.5, r = 1) => SFX.push([f, +(t + 0.03).toFixed(2), v, r]);
add("pop", 0.75, 0.55); add("pop", 3.9, 0.5); add("pop2", 4.55, 0.5); add("pop2", 5.2, 0.5); add("pop3", 5.85, 0.55);
for (const t of [2.4, 6.4, 10.3, 17.9]) SFX.push(["whoosh", +(t - 0.22).toFixed(2), 0.3, 1]); // orb moves; whoosh peaks late in its file
for (let k = 0; k < 7; k++) add("tock", 7.2 + 0.4 * k, 0.55, 1 + k * 0.06);
add("pop3", 9.6, 0.5);
[10.9, 11.05, 11.2, 11.35, 11.5, 11.65, 12.0, 12.15, 12.3, 12.45, 12.6, 12.95].forEach((t, i) => add("key", t, 0.4, [0.92, 1, 1.08][i % 3]));
add("lock", 14.9, 0.8);
SFX.push(["riser", 17.0, 0.5, 1]);
add("sparkle", 18.42, 0.45);

const CAPS = [
  ["Some days are heavy.", 0.43, 1.95],
  ["This is Sol,", 2.78, 3.9],
  ["a little orb that feels what you feel.", 3.9, 6.2],
  ["Check in every day,", 6.78, 8.0],
  ["and your streak keeps growing.", 8.0, 10.0],
  ["And the things you can’t tell anyone?", 10.58, 12.8],
  ["Write them here.", 12.8, 13.95],
  ["They’re encrypted,", 14.48, 15.8],
  ["and they never leave your phone.", 15.8, 17.5],
]; // the last spoken line is on the end card itself, so it has no caption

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

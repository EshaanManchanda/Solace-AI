// Builds index.html, every scene in compositions/, and captions from one table. Run: node build.mjs
// The voice lines set the clock: each scene lasts its line + 0.7 s (the line starts 0.25 s in); the last one holds longer.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const W = 1920, H = 1080;
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const clipLen = {};
const clipDur = (n) => (clipLen[n] ??= dur(`assets/clips/${n}.mp4`));

// The app's mood palettes and faces (mobile/src/theme/tokens.ts, mobile/src/components/sol.tsx).
const P = {
  1: ["#E6E0F5", "#B9ADDC", "#9A8CC8", "#A090CC"], 2: ["#DCE8F5", "#A7C1E0", "#86A6CF", "#7F9CC8"], 3: ["#FBE6DC", "#F2B8A0", "#E9A58B", "#E58E78"],
  4: ["#E4EFE8", "#A8C9B3", "#86B096", "#7CA58B"], 5: ["#FFF1CC", "#F7D27A", "#EDB951", "#E8A24A"],
};
const F = { 1: ["M40 66 Q50 57 60 66", 3.8, 49], 2: ["M41 64 Q50 60 59 64", 4.6, 48], 3: ["M42 62 Q50 65 58 62", 5.5, 46], 4: ["M40 60 Q50 68 60 60", 5.5, 46], 5: ["M37 57 Q50 75 63 57", 6.5, 45] };

// [id, label, title lines, support line, orb mood, clips [{src, from, len?, rate?}]]
const SCENES = [
  ["intro", "SOLACE", ["A calm AI", "companion"], "Meet Sol, the mascot. Here is everything it does.", 3, [{ src: "01-splash", from: 0.8, share: 0.45 }, { src: "02-home", from: 8.6, share: 0.55 }]],
  ["onboarding", "ONBOARDING", ["Four quick", "questions"], "Name, goals, how you feel, check-in time.", 3, [{ src: "00-onboarding", from: 10, rate: 1.8 }]],
  ["account", "ACCOUNT", ["Sign up, or", "look around"], "A labelled sample journey. Guests can upgrade.", 3, [{ src: "00-onboarding", from: 25.6 }]],
  ["home", "HOME", ["Your calm", "hub"], "Streak, last seven days, one suggestion from Sol.", 4, [{ src: "02-home", from: 8.8 }]],
  ["checkin", "CHECK-IN", ["How are you", "feeling?"], "Pick a face, name the feelings, add a note.", 3, [{ src: "03-checkin", from: 3.6 }]],
  ["orb", "THE ORB", ["Sol feels", "with you"], "Colour, face and message follow your mood.", 2, [{ src: "03-checkin", from: 14.2 }]],
  ["chat", "TALK TO SOL", ["An AI companion,", "clearly labelled"], "Replies from Google Gemini, streamed word by word.", 3, [{ src: "05-chat", from: 14.8 }]],
  ["memory", "MEMORY", ["Remembers only", "if you allow it"], "One switch, one clear button, gentle or direct tone.", 3, [{ src: "08-me", from: 6.8, share: 0.7, rate: 1.2 }, { src: "05-chat", from: 17.8, share: 0.3 }]],
  ["activities", "ACTIVITIES", ["Small things", "that help"], "A gentle plan, a tiny challenge, an affirmation, a prompt.", 4, [{ src: "13-activities", from: 15.5, share: 0.26 }, { src: "13-activities", from: 29.5, share: 0.26 }, { src: "13-activities", from: 41.5, share: 0.24 }, { src: "13-activities", from: 47.8, share: 0.24 }]],
  ["wellbeing", "WELLBEING", ["A one-minute", "check"], "The WHO-5: five questions. Sol goes gently.", 4, [{ src: "14-wellbeing", from: 8.2, rate: 1.6 }]],
  ["history", "CHAT HISTORY", ["Pick up where", "you left off"], "Continue, start new, or delete any conversation.", 3, [{ src: "12-history", from: 23.5, share: 0.4 }, { src: "12-history", from: 31, share: 0.6 }]],
  ["safety", "SAFETY", ["Help comes", "first"], "Tele-MANAS 14416, free, 24/7. Checked before any AI call.", 2, [{ src: "06-safety", from: 4.6, share: 0.65 }, { src: "08-me", from: 18.4, share: 0.35 }]],
  ["breathe", "BREATHE", ["Four slow", "cycles"], "A soft sound and a gentle haptic on your phone.", 4, [{ src: "04-breathe", from: 4.0 }]],
  ["calm", "CALM", ["Sounds, timers,", "a little play"], "Nature sounds, sleep timer, meditation, stopwatch, memory pairs.", 2, [{ src: "07-calm", from: 5.0, share: 0.2 }, { src: "07-calm", from: 13.5, share: 0.2 }, { src: "07-calm", from: 32, share: 0.2 }, { src: "07-calm", from: 43, share: 0.2 }, { src: "07-calm", from: 56, share: 0.2 }]],
  ["journey", "JOURNEY", ["Showing up,", "made visible"], "Week, streak, level, XP and badges.", 5, [{ src: "15-journey", from: 5.6 }]],
  ["private", "PRIVATE", ["Your answers stay", "on your phone"], "Encrypted on the device. Sharing is a separate, warned choice.", 4, [{ src: "09-friend", from: 11.0, rate: 1.1 }]],
  ["reminders", "REMINDERS", ["Gentle nudges,", "your times"], "Check-in, affirmation, breathing, self-care, evening, your own.", 3, [{ src: "10-reminders", from: 4.5 }]],
  ["built", "UNDER THE HOOD", ["Under the", "hood"], "A Node API, Postgres with row level security, Gemini.", 4, { diagram: [["Expo + React Native", "the app on your phone"], ["Node + Express API", "checks your login"], ["Supabase Postgres", "row level security"], ["Gemini", "via the Vercel AI SDK"]] }],
  ["design", "DESIGN", ["Calm by", "design"], "Soft palette, haptics, one action per screen.", 5, [{ src: "02-home", from: 9.0, share: 0.5 }, { src: "04-breathe", from: 6.0, share: 0.5 }]],
];
const END = { id: "close", hold: 2.4 };
const GAP = 0.7, LEAD = 0.25;
const lines = fs.readFileSync("SCRIPT.md", "utf8").match(/^    (\S.*)$/gm).map((l) => l.trim());
const vd = lines.map((_, i) => dur(`assets/voice/raw/${String(i + 1).padStart(2, "0")}.wav`));
if (lines.length !== SCENES.length + 1) throw new Error(`${lines.length} lines but ${SCENES.length + 1} scenes`);

// timeline
let t = 0;
const T = lines.map((text, i) => {
  const last = i === lines.length - 1;
  const d = vd[i] + LEAD + (last ? END.hold : GAP - LEAD);
  const o = { i, text, start: t, dur: +d.toFixed(2), line: +(t + LEAD).toFixed(2), vdur: vd[i] };
  t += d;
  return o;
});
const TOTAL = +t.toFixed(2);

const orbSvg = (id, mood, size) => {
  const [l, m, d, c] = P[mood], [mouth, ry, ey] = F[mood];
  return `<svg id="${id}-orb" class="orb" width="${size}" height="${size}" viewBox="0 0 100 100"><defs>
    <radialGradient id="${id}-g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${m}" stop-opacity="0.9" /><stop offset="1" stop-color="${m}" stop-opacity="0" /></radialGradient>
    <radialGradient id="${id}-b" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="${l}" /><stop offset="0.6" stop-color="${m}" /><stop offset="1" stop-color="${d}" /></radialGradient></defs>
    <circle cx="50" cy="50" r="50" fill="url(#${id}-g)" /><g transform="translate(50 50) scale(0.64) translate(-50 -50)">
    <circle cx="50" cy="50" r="46" fill="url(#${id}-b)" /><ellipse cx="36" cy="${ey}" rx="4" ry="${ry}" fill="#1F2924" /><ellipse cx="64" cy="${ey}" rx="4" ry="${ry}" fill="#1F2924" />
    <path d="${mouth}" stroke="#1F2924" stroke-width="3" stroke-linecap="round" fill="none" /><ellipse cx="28" cy="58" rx="5" ry="3" fill="${c}" opacity="0.5" /><ellipse cx="72" cy="58" rx="5" ry="3" fill="${c}" opacity="0.5" /></g></svg>`;
};

const HELPER = `    const tl = gsap.timeline({ paused: true });
    // fromTo that applies its starting values only on an element's first tween (later ones must not override the resting state)
    const seen = new Set();
    const ft = (sel, from, to, at) => { const first = !seen.has(sel); seen.add(sel); return tl.fromTo(sel, from, first ? to : { ...to, immediateRender: false }, at); };`;
const FONT = `@font-face { font-family: "Fraunces"; src: url("assets/fonts/fraunces-600.ttf"); font-weight: 600; }`;
const warnings = [];

SCENES.forEach(([id, label, title, support, mood, clips], k) => {
  const sc = T[k], sid = `s${String(k + 1).padStart(2, "0")}-${id}`;
  const diag = Array.isArray(clips) ? null : clips.diagram; // a clip-less scene: nodes drawn inside the phone screen
  const vids = (Array.isArray(clips) ? clips : []).map((c, j) => {
    const slot = c.share ? +(sc.dur * c.share).toFixed(2) : sc.dur;
    const at = j === 0 ? 0 : +(sc.dur * clips.slice(0, j).reduce((a, x) => a + (x.share ?? 1), 0)).toFixed(2);
    const rate = c.rate ?? 1;
    if (c.from + slot * rate > clipDur(c.src) + 0.05) warnings.push(`${sid}: ${c.src} needs ${(c.from + slot * rate).toFixed(1)}s but is ${clipDur(c.src).toFixed(1)}s (last frame will hold)`);
    return { ...c, slot, at, rate, id: `${sid}-v${j}` };
  });
  const first = k === 0; // scene 1 is the thumbnail: it must be fully formed at frame 0
  const html = `<template>
  <style>
    ${FONT}
    #root { position: absolute; inset: 0; }
    .lbl { position: absolute; left: 120px; top: 96px; font: 800 34px/40px Inter, sans-serif; letter-spacing: 0.18em; color: #2F5641; }
    .ttl { position: absolute; left: 120px; top: 150px; font: 600 104px/112px Fraunces, serif; letter-spacing: -0.015em; color: #1F2924; }
    .ttl .ln { display: block; white-space: nowrap; }
    .sup { position: absolute; left: 120px; top: 410px; width: 940px; font: 600 42px/56px Inter, sans-serif; color: #526059; }
    .orb { position: absolute; left: 96px; top: 560px; transform-origin: 50% 50%; }
    .scr { position: absolute; top: 80px; width: 425px; height: 920px; object-fit: cover; border-radius: 48px; background: #FBF7F2; }
    .dg { position: absolute; left: 1227px; top: 80px; width: 425px; height: 920px; border-radius: 48px; background: #FBF7F2; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; }
    .dn { width: 340px; padding: 22px 0 24px; border-radius: 28px; background: #fff; border: 3px solid #E2DCD3; text-align: center; }
    .dn b { display: block; font: 800 34px/40px Inter, sans-serif; color: #1F2924; }
    .dn i { display: block; font: 600 28px/36px Inter, sans-serif; color: #526059; font-style: normal; }
    .da { font: 800 38px/38px Inter, sans-serif; color: #2F5641; }
  </style>
  <div id="root" data-composition-id="${sid}" data-width="${W}" data-height="${H}">
    <div class="lbl" id="${sid}-lbl">${label}</div>
    <div class="ttl" id="${sid}-ttl">${title.map((l) => `<span class="ln">${l}</span>`).join("")}</div>
    <div class="sup" id="${sid}-sup">${support}</div>
    ${orbSvg(sid, mood, 300)}
${diag ? `    <div class="dg" id="${sid}-dg">${diag.map(([a, b], n) => `${n ? '<div class="da dgx">↓</div>' : ""}<div class="dn dgx"><b>${a}</b><i>${b}</i></div>`).join("")}</div>` : ""}
${vids.map((v) => `    <video id="${v.id}" class="clip scr" src="assets/clips/${v.src}.mp4" data-start="${v.at}" data-duration="${v.slot}" data-media-start="${v.from}"${v.rate !== 1 ? ` data-playback-rate="${v.rate}"` : ""} data-track-index="1" style="left: 1227px" muted playsinline></video>`).join("\n")}
  </div>
  <script>
${HELPER}
    ft("#${sid}-lbl", ${first ? '{ opacity: 1, y: 0, filter: "blur(0px)" }' : '{ opacity: 0, y: 14, filter: "blur(8px)" }'}, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.35, ease: "expo.out" }, 0.2);
    ft("#${sid}-ttl .ln", ${first ? '{ opacity: 1, y: 0, filter: "blur(0px)" }' : '{ opacity: 0, y: 44, filter: "blur(10px)" }'}, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.5, ease: "expo.out", stagger: 0.1 }, 0.3);
    ft("#${sid}-sup", ${first ? '{ opacity: 1, y: 0 }' : '{ opacity: 0, y: 16 }'}, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 0.8);
    ft("#${sid}-orb", ${first ? '{ opacity: 1, scale: 1 }' : '{ opacity: 0, scale: 0.6 }'}, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }, 0.55);
${vids.map((v) => `    ft("#${v.id}", ${first ? '{ opacity: 1, scale: 1 }' : '{ opacity: 0, scale: 1.04 }'}, { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" }, ${v.at});${k < SCENES.length - 1 || true ? `\n    ft("#${v.id}", { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "power1.in" }, ${(v.at + v.slot - 0.22).toFixed(2)});` : ""}`).join("\n")}
${diag ? `    ft("#${sid}-dg", ${first ? '{ opacity: 1 }' : '{ opacity: 0 }'}, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0.3);
    ft("#${sid}-dg .dgx", { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.4, ease: "expo.out", stagger: 1.0 }, 1.0);
    ft("#${sid}-dg", { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "power1.in" }, ${(sc.dur - 0.24).toFixed(2)});` : ""}
    ft("#${sid}-lbl,#${sid}-ttl,#${sid}-sup,#${sid}-orb", { opacity: 1 }, { opacity: 0, duration: 0.2, ease: "power1.in" }, ${(sc.dur - 0.24).toFixed(2)});
    window.__timelines["${sid}"] = tl;
  </script>
</template>
`;
  fs.writeFileSync(`compositions/${sid}.html`, html);
  sc.sid = sid;
});

// closing card
const ec = T[T.length - 1], eid = `s${String(T.length).padStart(2, "0")}-close`;
fs.writeFileSync(`compositions/${eid}.html`, `<template>
  <style>
    ${FONT}
    #root { position: absolute; inset: 0; }
    .orb { position: absolute; left: 70px; top: 120px; }
    #${eid}-mark { position: absolute; left: 760px; top: 250px; font: 600 190px/200px Fraunces, serif; color: #1F2924; letter-spacing: -0.02em; }
    #${eid}-mark span { display: inline-block; opacity: 0; }
    #${eid}-nxt { position: absolute; left: 764px; top: 500px; font: 700 50px/64px Inter, sans-serif; color: #2F5641; opacity: 0; }
    #${eid}-lst { position: absolute; left: 764px; top: 570px; font: 600 44px/58px Inter, sans-serif; color: #526059; }
    #${eid}-lst span { display: block; opacity: 0; }
    #${eid}-note { position: absolute; left: 764px; top: 900px; width: 960px; font: 600 34px/46px Inter, sans-serif; color: #526059; opacity: 0; text-wrap: balance; }
  </style>
  <div id="root" data-composition-id="${eid}" data-width="${W}" data-height="${H}">
    <svg id="${eid}-orb" class="orb" width="660" height="660" viewBox="0 0 100 100"><defs>
      <radialGradient id="${eid}-g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F7D27A" stop-opacity="0.9" /><stop offset="1" stop-color="#F7D27A" stop-opacity="0" /></radialGradient>
      <linearGradient id="${eid}-r" x1="0.1" y1="0.1" x2="0.9" y2="0.9"><stop offset="0" stop-color="#B9ADDC" /><stop offset="0.28" stop-color="#A7C1E0" /><stop offset="0.5" stop-color="#A8C9B3" /><stop offset="0.74" stop-color="#F7D27A" /><stop offset="1" stop-color="#F2B8A0" /></linearGradient>
      <radialGradient id="${eid}-s" cx="38%" cy="30%" r="55%"><stop offset="0" stop-color="#fff" stop-opacity="0.7" /><stop offset="1" stop-color="#fff" stop-opacity="0" /></radialGradient></defs>
      <circle cx="50" cy="50" r="50" fill="url(#${eid}-g)" /><g transform="translate(50 50) scale(0.64) translate(-50 -50)"><circle cx="50" cy="50" r="46" fill="url(#${eid}-r)" /><circle cx="50" cy="50" r="46" fill="url(#${eid}-s)" />
      <ellipse cx="36" cy="46" rx="4" ry="5.5" fill="#1F2924" /><ellipse cx="64" cy="46" rx="4" ry="5.5" fill="#1F2924" /><path d="M40 60 Q50 68 60 60" stroke="#1F2924" stroke-width="3" stroke-linecap="round" fill="none" /><ellipse cx="28" cy="58" rx="5" ry="3" fill="#E8A24A" opacity="0.5" /><ellipse cx="72" cy="58" rx="5" ry="3" fill="#E8A24A" opacity="0.5" /></g></svg>
    <div id="${eid}-mark"><span>S</span><span>o</span><span>l</span><span>a</span><span>c</span><span>e</span></div>
    <div id="${eid}-nxt">Next, on the roadmap:</div>
    <div id="${eid}-lst"><span>Hindi</span><span>Mood insights</span><span>A lock for your private space</span><span>Sign in with Google</span></div>
    <div id="${eid}-note">A calm companion, not a substitute for professional care.</div>
  </div>
  <script>
${HELPER}
    ft("#${eid}-orb", { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.8)" }, 0.2);
    ft("#${eid}-mark span", { opacity: 0, y: 40, filter: "blur(12px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.45, ease: "expo.out", stagger: 0.06 }, 0.5);
    ft("#${eid}-nxt", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" }, ${(vd[vd.length - 1] * 0.3).toFixed(2)});
    ft("#${eid}-lst span", { opacity: 0, y: 14, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.3, ease: "power3.out", stagger: 0.18 }, ${(vd[vd.length - 1] * 0.38).toFixed(2)});
    ft("#${eid}-note", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, ${(vd[vd.length - 1] * 0.75).toFixed(2)});
    window.__timelines["${eid}"] = tl;
  </script>
</template>
`);
ec.sid = eid;

// the phone bezel stays put across scenes and leaves for the closing card
const last = T[T.length - 1];
fs.writeFileSync("compositions/phone.html", `<template>
  <style>
    #root { position: absolute; inset: 0; }
    #phone-body { position: absolute; left: 1211px; top: 64px; width: 457px; height: 952px; border: 16px solid #1F2924; border-radius: 64px; box-sizing: border-box; box-shadow: 0 30px 60px rgba(31,41,36,0.22); }
  </style>
  <div id="root" data-composition-id="phone" data-width="${W}" data-height="${H}"><div id="phone-body"></div></div>
  <script>
${HELPER}
    ft("#phone-body", { opacity: 1, y: 0 }, { opacity: 1, y: 0, duration: 0.1 }, 0); // the phone is already there at frame 0 (the thumbnail)
    ft("#phone-body", { opacity: 1, x: 0 }, { opacity: 0, x: 80, duration: 0.4, ease: "power2.in" }, ${(last.start - 0.1).toFixed(2)});
    window.__timelines["phone"] = tl;
  </script>
</template>
`);

// captions: each spoken sentence is one group, timed by its share of the line's characters
const CAPS = [];
T.forEach((s) => {
  const sentences = s.text.match(/[^.?!]+[.?!]/g).map((x) => x.trim());
  const total = sentences.reduce((a, x) => a + x.length, 0);
  let used = 0;
  sentences.forEach((x) => {
    const a = s.line + 0.12 + (used / total) * (s.vdur - 0.2), b = s.line + 0.12 + ((used + x.length) / total) * (s.vdur - 0.2);
    CAPS.push([x, +a.toFixed(2), +b.toFixed(2)]);
    used += x.length;
  });
});
const isLastScene = (c) => c[1] >= last.start; // the closing card carries its own text
const caps = CAPS.filter((c) => !isLastScene(c));
fs.writeFileSync("compositions/captions.html", `<template>
  <style>
    #root { position: absolute; inset: 0; }
    .cap { position: absolute; left: 120px; top: 868px; width: 1000px; opacity: 0; }
    .pill { display: inline-block; max-width: 1000px; padding: 14px 28px 16px; border-radius: 22px; background: #ffffff; box-shadow: 0 10px 28px rgba(31, 41, 36, 0.14); font-family: Inter, sans-serif; font-weight: 800; font-size: 40px; line-height: 1.2; color: #1F2924; }
  </style>
  <div id="root" data-composition-id="captions" data-width="${W}" data-height="${H}">
${caps.map((c, i) => `    <div class="cap" id="cap-${i}"><span class="pill"${c[0].length > 125 ? ' style="font-size:34px"' : ""}>${c[0]}</span></div>`).join("\n")}
  </div>
  <script>
${HELPER}
${caps.map((c, i) => `    ft("#cap-${i}", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.14, ease: "power3.out" }, ${c[1].toFixed(2)});\n    ft("#cap-${i}", { opacity: 1 }, { opacity: 0, duration: 0.1, ease: "power1.in" }, ${Math.max(c[2] - 0.1, c[1] + 0.2).toFixed(2)});`).join("\n")}
    window.__timelines["captions"] = tl;
  </script>
</template>
`);

// root: scenes, voice, music, effects
const hosts = [{ id: "phone", start: 0, dur: TOTAL, z: 3 }, ...T.map((s) => ({ id: s.sid, start: s.start, dur: s.dur, z: 2 }))]
  .map((h) => `      <div id="${h.id}" class="clip" data-composition-id="${h.id}" data-composition-src="compositions/${h.id}.html" data-start="${h.start.toFixed(2)}" data-duration="${h.dur}" data-track-index="${h.z}" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:${h.z}"></div>`).join("\n");
const voices = T.map((s) => `      <audio id="vo-${s.i + 1}" class="clip" src="assets/voice/raw/${String(s.i + 1).padStart(2, "0")}.wav" data-start="${s.line}" data-duration="${s.vdur}" data-track-index="10" data-volume="1"></audio>`).join("\n");
const sfx = [];
T.forEach((s, i) => {
  if (i > 0) sfx.push(["whoosh", +(s.start - 0.22).toFixed(2), 0.3, 0.57]); // the scene change; the whoosh peaks late in its file
  if (i < T.length - 1) sfx.push(["pop", +(s.start + 0.5).toFixed(2), 0.45, 0.11]);   // the title lands
});
sfx.push(["riser", +(last.start - 1.2).toFixed(2), 0.4, 1.3], ["sparkle", +(last.start + 0.7).toFixed(2), 0.4, 1.5]);
const sfxTags = sfx.map(([f, s, v, d], i) => `      <audio id="sfx-${i}-${f}" class="clip" src="assets/sfx/${f}.wav" data-start="${s}" data-duration="${d}" data-track-index="${11 + (i % 7)}" data-volume="${v}"></audio>`).join("\n");
fs.writeFileSync("index.html", `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      :root { --ground: #FBF7F2; --ink: #1F2924; }
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--ground); }
      #ground { position: absolute; inset: 0; background: var(--ground); }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="${W}" data-height="${H}">
      <div id="ground"></div>
${hosts}
      <div id="captions" class="clip" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-track-kind="captions" data-width="${W}" data-height="${H}" style="z-index:5"></div>
${voices}
      <audio id="bgm" class="clip" src="assets/bgm/elevate.mp3" data-start="0" data-duration="${TOTAL}" data-track-index="19" data-volume="0.12" data-fade-out="2"></audio>
${sfxTags}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`);
fs.writeFileSync("data/timeline.json", JSON.stringify({ total: TOTAL, scenes: T.map((s) => ({ sid: s.sid, start: s.start, dur: s.dur, line: s.line, vdur: s.vdur })), captions: caps }, null, 1));
console.log(`total ${TOTAL}s, ${T.length} scenes, ${caps.length} captions, ${sfx.length} sfx`);
T.forEach((s) => console.log(String(s.start.toFixed(1)).padStart(6), String(s.dur).padStart(6), s.vdur.toFixed(2).padStart(6), s.sid));
warnings.forEach((w) => console.log("WARN", w));

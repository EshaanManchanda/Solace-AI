// Synthesizes six seamless nature loops (original, no licensing). Run: node scripts/gen-loops.mjs
// Seamless by construction: filters run over the buffer three times so their state wraps, and every
// modulation uses a whole number of cycles per loop. The script prints the seam step vs the typical step.
import fs from "node:fs";
const out = "mobile/assets/sounds";
const RATE = 11025;
const SECS = 10;
const N = RATE * SECS;
const TAU = 2 * Math.PI;

let seed = 7;
const rnd = () => { // mulberry32: deterministic so the files are reproducible
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const noise = () => Float32Array.from({ length: N }, () => rnd() * 2 - 1);
/** One-pole low-pass that wraps around the loop (3 passes so the start state matches the end). */
function lp(x, a) {
  const y = new Float32Array(N);
  let s = 0;
  for (let p = 0; p < 3; p++) for (let i = 0; i < N; i++) { s += a * (x[i] - s); y[i] = s; }
  return y;
}
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, f) => a.map((v, i) => v * f(i / N, i));
const add = (...xs) => xs[0].map((_, i) => xs.reduce((s, x) => s + x[i], 0));
const scale = (a, g) => a.map((v) => v * g);
const wave = (cycles, phase = 0) => (t) => Math.sin(TAU * (cycles * t + phase));

/** Short decaying bursts at random places; they wrap past the end so the seam stays clean. */
function bursts(count, ms, gain) {
  const y = new Float32Array(N);
  const len = Math.floor((ms / 1000) * RATE);
  for (let c = 0; c < count; c++) {
    const at = Math.floor(rnd() * N);
    const g = gain * (0.3 + 0.7 * rnd());
    for (let k = 0; k < len * 4; k++) y[(at + k) % N] += g * (rnd() * 2 - 1) * Math.exp(-k / len);
  }
  return y;
}

function chirps(freq, periodSec, pulses, gain) {
  const y = new Float32Array(N);
  const period = Math.round(periodSec * RATE);
  const pulse = Math.floor(0.022 * RATE);
  const gap = Math.floor(0.035 * RATE);
  for (let at = 0; at < N; at += period)
    for (let p = 0; p < pulses; p++)
      for (let k = 0; k < pulse; k++) {
        const i = (at + p * (pulse + gap) + k) % N;
        y[i] += gain * Math.sin(TAU * freq * (k / RATE)) * Math.sin((Math.PI * k) / pulse) ** 2;
      }
  return y;
}

const SOUNDS = {
  rain: () => add(scale(sub(lp(noise(), 0.55), lp(noise(), 0.05)), 0.9), bursts(90, 4, 0.25)),
  ocean: () => add(mul(lp(noise(), 0.03), (t) => 0.55 + 0.45 * wave(2, 0.1)(t)), mul(lp(noise(), 0.12), (t) => 0.12 + 0.1 * wave(2, 0.35)(t))),
  forest: () => add(mul(lp(noise(), 0.012), (t) => 0.6 + 0.4 * wave(1)(t) * wave(3, 0.2)(t)), scale(sub(lp(noise(), 0.1), lp(noise(), 0.03)), 0.12)),
  stream: () => {
    const burble = lp(noise(), 0.002);
    const peak = Math.max(...burble.map(Math.abs));
    return mul(sub(lp(noise(), 0.3), lp(noise(), 0.05)), (_, i) => 0.55 + 0.45 * (burble[i] / peak));
  },
  crickets: () => add(chirps(3600, 0.5, 3, 0.35), chirps(3900, 0.625, 4, 0.25), scale(lp(noise(), 0.02), 0.08)),
  campfire: () => add(scale(lp(noise(), 0.02), 3), scale(bursts(120, 6, 0.9), 1), scale(sub(lp(noise(), 0.4), lp(noise(), 0.1)), 0.04)),
};

function write(name, samples) {
  const peak = Math.max(...samples.map(Math.abs)) || 1;
  const buf = Buffer.alloc(44 + N * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(N * 2, 40);
  const norm = samples.map((v) => (v / peak) * 0.6);
  norm.forEach((v, i) => buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2));
  fs.writeFileSync(`${out}/loop-${name}.wav`, buf);
  let steps = 0;
  for (let i = 1; i < N; i++) steps += Math.abs(norm[i] - norm[i - 1]);
  const seam = Math.abs(norm[0] - norm[N - 1]);
  console.log(name.padEnd(9), `${(buf.length / 1024).toFixed(0)} KB`, `seam step ${seam.toFixed(4)} vs typical ${(steps / (N - 1)).toFixed(4)}`);
}

fs.mkdirSync(out, { recursive: true });
for (const [name, make] of Object.entries(SOUNDS)) write(name, make());

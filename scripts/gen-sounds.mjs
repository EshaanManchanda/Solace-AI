// Synthesizes the app's tiny UI sounds (original, no licensing). Run: node scripts/gen-sounds.mjs
import fs from "node:fs";
const out = "mobile/assets/sounds";
fs.mkdirSync(out, { recursive: true });

// notes: [freqHz, startSec, durSec, gain]; each note = sine + soft octave, exponential decay, short attack.
function render(name, rate, secs, notes, shape = "decay") {
  const n = Math.floor(rate * secs);
  const mix = new Float32Array(n);
  for (const [f, t0, d, g] of notes) {
    for (let i = Math.floor(t0 * rate); i < Math.min(n, Math.floor((t0 + d) * rate)); i++) {
      const t = i / rate - t0;
      const env = shape === "swell" ? Math.sin((Math.PI * t) / d) ** 2 : Math.min(1, t / 0.005) * Math.exp(-5 * (t / d));
      mix[i] += g * env * (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(4 * Math.PI * f * t));
    }
  }
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, mix[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(`${out}/${name}.wav`, buf);
  console.log(name, buf.length, "bytes");
}

render("tap", 22050, 0.06, [[880, 0, 0.06, 0.3]]);
render("chime", 22050, 1.0, [[660, 0, 0.7, 0.28], [990, 0.12, 0.8, 0.24]]);
render("streak", 22050, 1.1, [[523, 0, 0.5, 0.25], [659, 0.14, 0.5, 0.25], [784, 0.28, 0.8, 0.25]]);
render("breathe", 8000, 3, [[220, 0, 3, 0.22], [330, 0, 3, 0.12]], "swell");

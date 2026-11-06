// Renders the multicolour Sol orb to the native icon files with headless Chrome (no image library needed).
// Run: node scripts/gen-icons.mjs   (needs Chrome at the path below; Windows default)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const out = "mobile/assets";
// mood palette, same values as mobile/src/theme/tokens.ts `orb`
const M = { lav: "#B9ADDC", blue: "#A7C1E0", sage: "#A8C9B3", gold: "#F7D27A", peach: "#F2B8A0" };
const INK = "#1F2924";
const CREAM = "#FBF7F2";

// halo: five soft blobs around a ring, one per mood colour
const ring = Object.values(M).map((c, i) => {
  const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
  return `<circle cx="${512 + Math.cos(a) * 190}" cy="${512 + Math.sin(a) * 190}" r="170" fill="${c}" opacity=".55"/>`;
}).join("");

const svg = ({ halo, bg }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<defs>
  <filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70"/></filter>
  <linearGradient id="body" x1="0.1" y1="0.1" x2="0.9" y2="0.9">
    <stop offset="0" stop-color="${M.lav}"/><stop offset=".28" stop-color="${M.blue}"/><stop offset=".5" stop-color="${M.sage}"/>
    <stop offset=".74" stop-color="${M.gold}"/><stop offset="1" stop-color="${M.peach}"/>
  </linearGradient>
  <radialGradient id="shine" cx=".38" cy=".3" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ""}
${halo ? `<g filter="url(#b)">${ring}</g>` : ""}
<circle cx="512" cy="512" r="270" fill="url(#body)"/>
<circle cx="512" cy="512" r="270" fill="url(#shine)"/>
<ellipse cx="430" cy="490" rx="24" ry="33" fill="${INK}"/><ellipse cx="594" cy="490" rx="24" ry="33" fill="${INK}"/>
<ellipse cx="372" cy="560" rx="30" ry="18" fill="#E58E78" opacity=".45"/><ellipse cx="652" cy="560" rx="30" ry="18" fill="#E58E78" opacity=".45"/>
<path d="M452 570 Q512 622 572 570" stroke="${INK}" stroke-width="20" stroke-linecap="round" fill="none"/>
</svg>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "solace-icons-"));
function render(name, opts, size = 1024) {
  const html = path.join(tmp, `${name}.html`);
  fs.writeFileSync(html, `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>${svg(opts)}`);
  // Chrome's window has a minimum size, so small icons render large at a reduced device scale factor.
  const win = Math.max(size, 500);
  execFileSync(CHROME, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000",
    `--force-device-scale-factor=${size / win}`, `--window-size=${win},${win}`,
    `--screenshot=${path.resolve(out, name)}`, `file:///${html.replace(/\\/g, "/")}`,
  ], { stdio: "ignore" });
  console.log(name, fs.statSync(path.join(out, name)).size, "bytes");
}

render("icon.png", { halo: true, bg: CREAM }); // iOS/Android legacy icon: opaque cream
render("adaptive-icon.png", { halo: true }); // Android foreground: transparent, orb inside the safe zone
render("splash-icon.png", { halo: true }); // transparent over the cream splash background
render("favicon.png", { halo: false }, 96);

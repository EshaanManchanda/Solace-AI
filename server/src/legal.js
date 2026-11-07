// Public privacy policy + terms, served by the API so the store listings have a stable URL with no extra hosting.
// ponytail: plain templates; have a lawyer review before a commercial launch.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const UPDATED = "7 November 2026";

const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} · Solace</title>
<style>body{font:17px/1.6 system-ui,sans-serif;max-width:40rem;margin:0 auto;padding:1.5rem 1rem 4rem;color:#2b2a28;background:#fbf7f2}h1{font-size:1.8rem}h2{font-size:1.15rem;margin-top:2rem}a{color:#4f7a62}</style>
</head><body><h1>${title}</h1><p><em>Last updated ${UPDATED}</em></p>${body}</body></html>`;

const contactLine = (email) =>
  email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : "<strong>(The contact address is not set on this server yet.)</strong>";

export const privacyHtml = (email) =>
  page(
    "Privacy Policy",
    `<p>Solace is a calm wellness companion. This explains what it stores, who handles it, and how you stay in control.</p>
<h2>What we collect</h2>
<ul><li>Your name, goals and onboarding answers, if you give them.</li>
<li>Your mood check-ins: mood, feelings, optional notes and the date.</li>
<li>Your chats with Sol, your activity (breathing, affirmations, reflections, challenges), your streak and XP, and an optional wellbeing score.</li>
<li>Your reminder preferences.</li>
<li>An email address, only if you choose to save your space with one. Guests have no email.</li></ul>
<p>Your <strong>Private space</strong> is encrypted and stays on your phone. It is never sent to us.</p>
<h2>Who processes it</h2>
<ul><li><strong>Supabase</strong> stores your account and data and handles sign-in.</li>
<li><strong>Google Gemini</strong> writes Sol's replies. Your messages, and, if "Let Sol remember me" is on, your recent moods, earlier chats and wellbeing score, are sent to Google's Gemini API to produce a reply.</li>
<li>Our hosting provider runs the Solace server.</li></ul>
<p>We do not sell your data, show ads, or use analytics or tracking.</p>
<h2>Your choices</h2>
<ul><li>Turn off "Let Sol remember me" so Sol stops using your history.</li>
<li>"Clear what Sol remembers" deletes your chats and wellbeing score.</li>
<li>You can delete your account at any time with "Delete my account" in the Me tab. It permanently removes your account and all stored data, and cannot be undone.</li></ul>
<h2>Not medical care</h2>
<p>Solace is not a substitute for professional care. If you may be in danger, call 112. In India, Tele-MANAS (14416) is free and open 24/7.</p>
<h2>Children</h2>
<p>Solace is not meant for children under 13.</p>
<h2>Contact</h2>
<p>Questions or requests: ${contactLine(email)}</p>`,
  );

export const termsHtml = (email) =>
  page(
    "Terms of Use",
    `<p>By using Solace you agree to these terms.</p>
<h2>What Solace is</h2>
<p>Solace is a wellness companion. Sol is an AI. It can be wrong, and it is not a therapist. Solace is not a substitute for professional care, diagnosis or treatment.</p>
<h2>In an emergency</h2>
<p>If you might hurt yourself or are in danger, call 112 or Tele-MANAS at 14416 (free, 24/7) now.</p>
<h2>Your account and content</h2>
<p>You own what you write. You can delete your account and data at any time from the Me tab. Please don't misuse the service or try to overload it.</p>
<h2>Availability</h2>
<p>Solace is provided as is, without warranty. Features may change or be unavailable.</p>
<h2>Contact</h2>
<p>${contactLine(email)}</p>`,
  );

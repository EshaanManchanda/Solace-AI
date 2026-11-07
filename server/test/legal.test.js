import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";

async function get(path, contact) {
  const saved = { ...process.env };
  if (contact) process.env.CONTACT_EMAIL = contact; else delete process.env.CONTACT_EMAIL;
  const server = createApp({}).listen(0); // public pages: no auth, no Supabase keys needed
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`);
    return { res, html: await res.text() };
  } finally {
    server.close();
    process.env = saved;
  }
}

test("/privacy is a public HTML page that names what is collected, who processes it, and how to delete", async () => {
  const { res, html } = await get("/privacy", "help@example.org");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /text\/html/);
  for (const must of [/Supabase/, /Gemini/, /delete your account/i, /14416/, /help@example\.org/]) assert.match(html, must);
});

test("/terms states Solace is not medical care and gives the crisis line", async () => {
  const { res, html } = await get("/terms", "help@example.org");
  assert.equal(res.status, 200);
  assert.match(html, /not a substitute for professional/i);
  assert.match(html, /14416/);
});

test("legal pages escape the contact address and never ship a placeholder silently", async () => {
  const { html } = await get("/privacy", '<script>alert(1)</script>');
  assert.doesNotMatch(html, /<script>alert/);
  const none = await get("/privacy");
  assert.match(none.html, /contact address is not set/i);
});

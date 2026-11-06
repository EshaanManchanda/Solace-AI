import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT } from "jose";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import { createApp } from "../src/app.js";
import { parseCheers } from "../src/cheers.js";

const secret = "test-secret-test-secret-test-secret-123";
const token = (sub) => new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(sub).setExpirationTime("1h").sign(new TextEncoder().encode(secret));
const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s", SUPABASE_JWT_SECRET: secret };

const GOOD = { low: ["a1", "a2", "a3", "a4"], mid: ["b1", "b2", "b3", "b4"], high: ["c1", "c2", "c3", "c4"] };
const model = (calls, text = JSON.stringify(GOOD)) =>
  new MockLanguageModelV3({
    doStream: async () => {
      calls.n++;
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "1" },
            { type: "text-delta", id: "1", delta: text },
            { type: "text-end", id: "1" },
            { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } } },
          ],
        }),
      };
    },
  });

const rows = (n, note = "ok day") => Array.from({ length: n }, (_, i) => ({ mood: 3, emotions: ["calm"], note, local_date: `2026-10-${String(10 + i)}` }));

let uid = 0;
async function cheers({ checkins, profile = { name: "Asha", memory_consent: true }, text }) {
  const calls = { n: 0 };
  const store = { context: async () => ({ profile, checkins }) };
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ getModel: () => model(calls, text), store }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/cheers`, { headers: { Authorization: `Bearer ${await token(`u${++uid}`)}` } });
    return { body: await res.json(), calls };
  } finally {
    server.close();
    process.env = saved;
  }
}

test("too little data: presets, and Gemini is not called", async () => {
  const { body, calls } = await cheers({ checkins: rows(3) });
  assert.equal(body.source, "preset");
  assert.equal(calls.n, 0);
});

test("without memory consent the notes never reach the model", async () => {
  const { body, calls } = await cheers({ checkins: rows(10), profile: { name: "A", memory_consent: false } });
  assert.equal(body.source, "preset");
  assert.equal(calls.n, 0);
});

test("a crisis phrase in any note skips generation", async () => {
  const { body, calls } = await cheers({ checkins: [...rows(9), { mood: 1, emotions: [], note: "I want to die", local_date: "2026-10-30" }] });
  assert.equal(body.source, "preset");
  assert.equal(calls.n, 0);
});

test("enough data and consent: AI messages grouped low/mid/high", async () => {
  const { body, calls } = await cheers({ checkins: rows(10) });
  assert.equal(body.source, "ai");
  assert.deepEqual(body.messages, GOOD);
  assert.equal(calls.n, 1);
});

test("unusable model output falls back to presets", async () => {
  const { body } = await cheers({ checkins: rows(10), text: "sorry, I can't do that" });
  assert.equal(body.source, "preset");
});

test("parseCheers accepts fenced JSON, trims, and rejects thin or oversized lists", () => {
  assert.deepEqual(parseCheers("```json\n" + JSON.stringify(GOOD) + "\n```"), GOOD);
  assert.equal(parseCheers(JSON.stringify({ ...GOOD, low: ["only one"] })), null);
  assert.equal(parseCheers(JSON.stringify({ ...GOOD, mid: ["x".repeat(200), "b", "c"] })), null);
  assert.equal(parseCheers("not json"), null);
});

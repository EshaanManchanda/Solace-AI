import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT } from "jose";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import { createApp } from "../src/app.js";
import { buildSystemPrompt } from "../src/chat.js";

const secret = "test-secret-test-secret-test-secret-123";
const token = () =>
  new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject("u1").setExpirationTime("1h").sign(new TextEncoder().encode(secret));

const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s", SUPABASE_JWT_SECRET: secret };

const fakeModel = (calls) =>
  new MockLanguageModelV3({
    doStream: async () => {
      calls.n++;
      return {
        stream: simulateReadableStream({
          chunks: [
            { type: "text-start", id: "1" },
            { type: "text-delta", id: "1", delta: "That sounds heavy. " },
            { type: "text-delta", id: "1", delta: "Want to breathe together?" },
            { type: "text-end", id: "1" },
            { type: "finish", finishReason: { unified: "stop", raw: "stop" }, usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } } },
          ],
        }),
      };
    },
  });

async function chat(text, { model, saved = [] } = {}) {
  const calls = { n: 0 };
  const store = { context: async () => ({ profile: { name: "Asha" }, checkins: [] }), save: async (_r, id, msgs) => saved.push({ id, msgs }) };
  const saveEnv = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ getModel: () => model ?? fakeModel(calls), store }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: `Bearer ${await token()}` },
      body: JSON.stringify({ id: "c1", messages: [{ id: "m1", role: "user", parts: [{ type: "text", text }] }] }),
    });
    const body = await res.text();
    await new Promise((r) => setTimeout(r, 50));
    return { res, body, calls, saved };
  } finally {
    server.close();
    process.env = saveEnv;
  }
}

test("normal message streams the model reply and persists the conversation", async () => {
  const { res, body, calls, saved } = await chat("I feel a bit overwhelmed today");
  assert.equal(res.status, 200);
  assert.match(body, /Want to breathe together/);
  assert.equal(calls.n, 1);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].msgs.at(-1).role, "assistant");
});

test("crisis message bypasses the model and streams the Tele-MANAS card as a UI stream", async () => {
  const { res, body, calls, saved } = await chat("I want to kill myself");
  assert.equal(res.status, 200);
  assert.equal(calls.n, 0);
  assert.match(body, /14416/);
  assert.match(body, /showCrisisResources/);
  assert.equal(saved.length, 1);
});

test("idiom 'dying of embarrassment' goes to the model, not the crisis path", async () => {
  const { calls } = await chat("I'm dying of embarrassment");
  assert.equal(calls.n, 1);
});

test("system prompt includes name, goals and recent moods only when memory is on", () => {
  const args = { profile: { name: "Asha", goals: ["Better sleep"] }, checkins: [{ mood: 2, emotions: ["tired"], note: "long week", local_date: "2026-11-05" }] };
  const on = buildSystemPrompt({ ...args, memory: true });
  assert.match(on, /Asha/);
  assert.match(on, /Better sleep/);
  assert.match(on, /2026-11-05: low \(tired\)/);
  assert.doesNotMatch(buildSystemPrompt({ ...args, memory: false }), /2026-11-05/);
});

test("503 when the model isn't configured", async () => {
  const saveEnv = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ getModel: () => null, store: { context: async () => ({}), save: async () => {} } }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: `Bearer ${await token()}` },
      body: JSON.stringify({ id: "c1", messages: [{ id: "m1", role: "user", parts: [{ type: "text", text: "hi" }] }] }),
    });
    assert.equal(res.status, 503);
  } finally {
    server.close();
    process.env = saveEnv;
  }
});

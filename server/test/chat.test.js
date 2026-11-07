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

test("withFallback uses the next model when the first fails before streaming", async () => {
  const { withFallback } = await import("../src/model.js");
  const { streamText } = await import("ai");
  const down = new MockLanguageModelV3({ modelId: "down", doStream: async () => { throw Object.assign(new Error("high demand"), { statusCode: 503 }); } });
  const calls = { n: 0 };
  const result = streamText({ model: withFallback([down, fakeModel(calls)]), prompt: "hi", maxRetries: 0 });
  assert.match(await result.text, /breathe together/);
  assert.equal(calls.n, 1);
});

test("withFallback abandons a model that hangs before responding", async () => {
  const { withFallback } = await import("../src/model.js");
  const { streamText } = await import("ai");
  const hang = new MockLanguageModelV3({
    modelId: "hang",
    doStream: ({ abortSignal }) => new Promise((_, reject) => abortSignal.addEventListener("abort", () => reject(new Error("aborted")))),
  });
  const calls = { n: 0 };
  const t0 = Date.now();
  const result = streamText({ model: withFallback([hang, fakeModel(calls)], 150), prompt: "hi", maxRetries: 0 });
  assert.match(await result.text, /breathe together/);
  assert.ok(Date.now() - t0 < 2000);
});

test("withFallback skips a model that just failed (cooldown)", async () => {
  const { withFallback } = await import("../src/model.js");
  const { streamText } = await import("ai");
  const bad = { n: 0 };
  const down = new MockLanguageModelV3({ modelId: "down2", doStream: async () => { bad.n++; throw new Error("quota"); } });
  const model = withFallback([down, fakeModel({ n: 0 })], 1000, 60_000);
  for (let i = 0; i < 3; i++) await streamText({ model, prompt: "hi", maxRetries: 0 }).text;
  assert.equal(bad.n, 1);
});

test("rate limit: the 21st message in a minute is refused", async () => {
  const { tooMany } = await import("../src/chat.js");
  const t = Date.now();
  for (let i = 0; i < 20; i++) assert.equal(tooMany("rl-user", t + i), false);
  assert.equal(tooMany("rl-user", t + 21), true);
  assert.equal(tooMany("rl-user", t + 61_000), false); // window slides
});

test("prompt uses earlier chats, wellbeing and style only with memory on", async () => {
  const { pastFrom } = await import("../src/store.js");
  const past = pastFrom([{ created_at: "2026-11-05T10:00:00Z", parts: [{ type: "text", text: "My exam is on Friday and I can't sleep" }] }, { created_at: "x", parts: [{ type: "text", text: "hi" }] }]);
  assert.equal(past.length, 1);
  const profile = { style: "direct", wellbeing: { score: 32, date: "2026-11-06" } };
  const on = buildSystemPrompt({ profile, past });
  assert.match(on, /exam is on Friday/);
  assert.match(on, /WHO-5/);
  assert.match(on, /brisk and practical/);
  assert.doesNotMatch(buildSystemPrompt({ profile, past, memory: false }), /exam is on Friday|WHO-5/);
});

test("rememberedLabel names only what is actually used, and nothing when memory is off", async () => {
  const { rememberedLabel } = await import("../src/chat.js");
  const ctx = { profile: { wellbeing: { score: 40, date: "d" } }, checkins: [{}], past: [{}, {}] };
  assert.equal(rememberedLabel(ctx), "Sol is remembering earlier chats, recent moods, your wellbeing check");
  assert.equal(rememberedLabel({ checkins: [], past: [] }), null);
  assert.equal(rememberedLabel(ctx, false), null);
});

test("tool schemas accept a model line well past the old 120-char limit", async () => {
  const { tools } = await import("../src/chat.js");
  const long = "x".repeat(200);
  for (const [name, input] of [["suggestBreathing", { reason: long }], ["suggestAffirmation", { affirmation: long }], ["suggestReflection", { prompt: long }], ["suggestChallenge", { title: long.slice(0, 100), detail: long }], ["suggestPlan", { title: "t", steps: [long, long] }], ["suggestWellbeingCheck", { reason: long }]]) {
    assert.ok(tools[name].inputSchema.safeParse(input).success, name);
  }
});

test("a crisis message still gets the crisis reply when the user is over the rate limit", async () => {
  const { tooMany } = await import("../src/chat.js");
  for (let i = 0; i < 25; i++) tooMany("u1");
  const { res, body, calls } = await chat("I want to kill myself");
  assert.equal(res.status, 200);
  assert.equal(calls.n, 0);
  assert.match(body, /14416/);
});

test("malformed message parts give a JSON 400, not a crash", async () => {
  const saveEnv = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ getModel: () => fakeModel({ n: 0 }), store: { context: async () => ({}), save: async () => {} } }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: `Bearer ${await token()}` },
      body: JSON.stringify({ id: "c9", messages: [{ role: "user", parts: "not-an-array" }] }),
    });
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: "invalid_request" });
  } finally {
    server.close();
    process.env = saveEnv;
  }
});

test("a non-UUID conversation id is a 400, not a database error", async () => {
  const saveEnv = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ getModel: () => null, store: {} }).listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const headers = { Authorization: `Bearer ${await token()}` };
    assert.equal((await fetch(`${base}/conversations/nope/messages`, { headers })).status, 400);
    assert.equal((await fetch(`${base}/conversations/nope`, { method: "DELETE", headers })).status, 400);
  } finally {
    server.close();
    process.env = saveEnv;
  }
});

test("global ceiling: model calls across all users are capped per minute", async () => {
  const { overCapacity } = await import("../src/chat.js");
  const t = Date.now() + 10 * 60_000;
  for (let i = 0; i < 60; i++) assert.equal(overCapacity(t + i), false);
  assert.equal(overCapacity(t + 61), true);
  assert.equal(overCapacity(t + 61_000 + 100), false); // window slides
});

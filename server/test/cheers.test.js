import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT } from "jose";
import { MockLanguageModelV3, simulateReadableStream } from "ai/test";
import { createApp } from "../src/app.js";
import { parseCheers } from "../src/cheers.js";

const secret = "test-secret-test-secret-test-secret-123";
const token = (sub) => new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(sub).setExpirationTime("1h").sign(new TextEncoder().encode(secret));
const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s", SUPABASE_JWT_SECRET: secret };

const line = (text, tags = []) => ({ text, tags });
const GOOD = {
  low: [line("a1", ["lonely"]), line("a2"), line("a3"), line("a4")],
  mid: [line("b1"), line("b2"), line("b3"), line("b4")],
  high: [line("c1"), line("c2"), line("c3"), line("c4")],
};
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

const checkins = (n, note = "ok day") => Array.from({ length: n }, (_, i) => ({ mood: 3, emotions: ["calm"], note, local_date: `2026-10-${10 + i}` }));
const preset = (bucket, body, tags = []) => ({ id: `p-${body}`, bucket, body, tags, source: "preset", created_at: "2026-01-01T00:00:00Z" });
const PRESETS = () => [
  preset("low", "preset-any"),
  preset("low", "preset-sad", ["sad"]),
  preset("low", "preset-lonely", ["lonely"]),
  preset("mid", "preset-mid"),
  preset("high", "preset-high"),
];

let uid = 0;
/** Runs one or more GET /cheers calls for the same user against an in-memory table. */
async function cheers({ history = [], profile = { name: "Asha", memory_consent: true }, text, rows = PRESETS(), queries = ["mood=1"] }) {
  const calls = { n: 0 };
  const store = {
    context: async () => ({ profile, checkins: history }),
    cheers: async (_req, bucket) => rows.filter((r) => r.bucket === bucket),
    addCheers: async (_req, add) => rows.push(...add.map((r, i) => ({ ...r, id: `ai-${rows.length + i}`, created_at: new Date().toISOString() }))),
  };
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ getModel: () => model(calls, text), store }).listen(0);
  const auth = { Authorization: `Bearer ${await token(`u${++uid}`)}` };
  try {
    const out = [];
    for (const q of queries) {
      const res = await fetch(`http://127.0.0.1:${server.address().port}/cheers?${q}`, { headers: auth });
      out.push({ status: res.status, body: await res.json() });
    }
    return { out, first: out[0], calls, rows };
  } finally {
    server.close();
    process.env = saved;
  }
}

test("the mood picks the bucket and only that bucket's messages come back", async () => {
  const { first, calls } = await cheers({ queries: ["mood=2"] });
  assert.deepEqual(first.body.messages.map((m) => m.text).sort(), ["preset-any", "preset-lonely", "preset-sad"]);
  assert.equal(calls.n, 0);
});

test("emotion tags rank matching messages first", async () => {
  const { first } = await cheers({ queries: ["mood=1&emotions=lonely"] });
  assert.equal(first.body.messages[0].text, "preset-lonely");
});

test("invalid mood is a 400", async () => {
  const { first } = await cheers({ queries: ["mood=9"] });
  assert.equal(first.status, 400);
});

test("without memory consent the notes never reach the model", async () => {
  const { calls, first } = await cheers({ history: checkins(10), profile: { name: "A", memory_consent: false } });
  assert.equal(calls.n, 0);
  assert.equal(first.body.ai, false);
});

test("a crisis phrase in any note skips generation", async () => {
  const { calls } = await cheers({ history: [...checkins(9), { mood: 1, emotions: [], note: "I want to die", local_date: "2026-10-30" }] });
  assert.equal(calls.n, 0);
});

test("too little history: no Gemini call", async () => {
  const { calls } = await cheers({ history: checkins(3) });
  assert.equal(calls.n, 0);
});

test("enough history: Gemini lines are stored with tags and served; a second call the same day reuses them", async () => {
  const { out, calls, rows } = await cheers({ history: checkins(10), queries: ["mood=1&emotions=lonely", "mood=1&emotions=lonely"] });
  assert.equal(calls.n, 1);
  assert.equal(rows.filter((r) => r.source === "ai").length, 12);
  assert.deepEqual(rows.find((r) => r.body === "a1").tags, ["lonely"]);
  assert.equal(out[0].body.ai, true);
  assert.equal(out[0].body.messages[0].text, "a1"); // AI line tagged lonely outranks untagged presets
});

test("unusable model output stores nothing and presets still answer", async () => {
  const { first, rows } = await cheers({ history: checkins(10), text: "sorry, I can't do that" });
  assert.equal(rows.filter((r) => r.source === "ai").length, 0);
  assert.equal(first.body.ai, false);
  assert.ok(first.body.messages.length > 0);
});

test("parseCheers keeps lines and known tags, trims, and rejects thin or oversized lists", () => {
  const ok = parseCheers("```json\n" + JSON.stringify({ ...GOOD, mid: [line(" b1 ", ["tired", "bogus"]), line("b2"), line("b3")] }) + "\n```");
  assert.deepEqual(ok.mid[0], { text: "b1", tags: ["tired"] });
  assert.equal(parseCheers(JSON.stringify({ ...GOOD, low: [line("only one")] })), null);
  assert.equal(parseCheers(JSON.stringify({ ...GOOD, mid: [line("x".repeat(200)), line("b"), line("c")] })), null);
  assert.equal(parseCheers("not json"), null);
});

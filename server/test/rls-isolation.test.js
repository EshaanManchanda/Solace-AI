// Medium test: needs the local stack (`docker compose up -d`). Skipped automatically when the gateway isn't reachable.
// Guards the product's core security claim: one user can never read, change or delete another user's rows.
// Talks to PostgREST directly with each user's own JWT, so it exercises RLS itself rather than the Express layer.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const GATEWAY = process.env.GATEWAY_URL || "http://localhost:8000";
const up = await fetch(`${GATEWAY}/healthz`, { signal: AbortSignal.timeout(1500) }).then((r) => r.ok, () => false);

function anonKey() {
  if (process.env.ANON_KEY) return process.env.ANON_KEY;
  try {
    return /^ANON_KEY=(.+)$/m.exec(readFileSync(new URL("../../.env", import.meta.url), "utf8"))?.[1].trim();
  } catch {}
}
const KEY = up ? anonKey() : undefined;
const skip = !up ? "local stack not running" : !KEY && "ANON_KEY not found (env or root .env)";

const DAY = "2026-11-07";

async function guest() {
  const res = await fetch(`${GATEWAY}/auth/v1/signup`, { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: "{}" });
  const j = await res.json();
  assert.ok(j.access_token, `anonymous sign-in failed: ${res.status} ${JSON.stringify(j).slice(0, 120)}`);
  return { id: j.user.id, token: j.access_token };
}

/** PostgREST call as `who` (a guest, or null for the bare anon key). Returns { status, rows }. */
async function rest(who, method, path, body) {
  const res = await fetch(`${GATEWAY}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY, Authorization: `Bearer ${who?.token ?? KEY}`, "content-type": "application/json", Prefer: "return=representation" },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let rows;
  try { rows = JSON.parse(text); } catch { rows = text; }
  return { status: res.status, rows };
}
const ok = (r, what) => assert.ok(r.status >= 200 && r.status < 300, `${what}: ${r.status} ${JSON.stringify(r.rows).slice(0, 160)}`);
const denied = (r, what) => assert.ok(r.status >= 400, `${what} should be refused, got ${r.status} ${JSON.stringify(r.rows).slice(0, 160)}`);

// One pair of users shared by every test: A owns data, B is the stranger.
let a, b, convId;
async function setup() {
  if (a) return;
  [a, b] = [await guest(), await guest()];
  ok(await rest(a, "POST", "profiles", { user_id: a.id, name: "Alice" }), "A profile");
  ok(await rest(a, "POST", "mood_checkins", { user_id: a.id, mood: 2, local_date: DAY, note: "private note" }), "A checkin");
  ok(await rest(a, "POST", "activities", { user_id: a.id, type: "breathe", xp: 5, local_date: DAY }), "A activity");
  ok(await rest(a, "POST", "reminder_prefs", { user_id: a.id, prefs: { daily: true } }), "A reminders");
  const conv = await rest(a, "POST", "conversations", { user_id: a.id, title: "secret chat" });
  ok(conv, "A conversation");
  convId = conv.rows[0].id;
  ok(await rest(a, "POST", "messages", { conversation_id: convId, user_id: a.id, role: "user", parts: [{ type: "text", text: "private" }] }), "A message");
  ok(await rest(a, "POST", "cheer_messages", { user_id: a.id, bucket: "low", body: `a-only ${a.id}`, source: "ai" }), "A cheer");
}

const OWN_TABLES = ["profiles", "mood_checkins", "activities", "reminder_prefs", "conversations", "messages"];

test("each user can read their own rows (sanity: the setup really wrote data)", { skip }, async () => {
  await setup();
  for (const t of OWN_TABLES) assert.ok((await rest(a, "GET", `${t}?select=user_id`)).rows.length >= 1, `A sees no ${t}`);
});

test("another user reads none of A's rows, in any table", { skip }, async () => {
  await setup();
  for (const t of OWN_TABLES) assert.deepEqual((await rest(b, "GET", `${t}?select=*`)).rows, [], `B can read ${t}`);
  assert.deepEqual((await rest(b, "GET", `messages?conversation_id=eq.${convId}`)).rows, [], "B can read A's chat by id");
});

test("a request with only the public anon key reads nothing", { skip }, async () => {
  await setup();
  for (const t of OWN_TABLES) {
    const r = await rest(null, "GET", `${t}?select=*`);
    assert.ok(!Array.isArray(r.rows) || r.rows.length === 0, `anon key can read ${t}`);
  }
});

test("another user cannot update A's rows (nothing matches, nothing changes)", { skip }, async () => {
  await setup();
  assert.deepEqual((await rest(b, "PATCH", `profiles?user_id=eq.${a.id}`, { name: "hacked" })).rows, []);
  assert.deepEqual((await rest(b, "PATCH", `mood_checkins?user_id=eq.${a.id}`, { mood: 5 })).rows, []);
  assert.deepEqual((await rest(b, "PATCH", `conversations?id=eq.${convId}`, { title: "hacked" })).rows, []);
  assert.equal((await rest(a, "GET", "profiles?select=name")).rows[0].name, "Alice");
  assert.equal((await rest(a, "GET", "mood_checkins?select=mood")).rows[0].mood, 2);
});

test("another user cannot delete A's rows", { skip }, async () => {
  await setup();
  for (const [t, q] of [["conversations", `id=eq.${convId}`], ["mood_checkins", `user_id=eq.${a.id}`], ["activities", `user_id=eq.${a.id}`]])
    assert.deepEqual((await rest(b, "DELETE", `${t}?${q}`)).rows, [], `B deleted from ${t}`);
  assert.equal((await rest(a, "GET", "conversations?select=id")).rows.length, 1, "A's conversation vanished");
  assert.equal((await rest(a, "GET", "messages?select=id")).rows.length, 1, "A's message vanished");
});

test("another user cannot insert rows that claim to belong to A", { skip }, async () => {
  await setup();
  denied(await rest(b, "POST", "mood_checkins", { user_id: a.id, mood: 1, local_date: "2026-11-06" }), "checkin as A");
  denied(await rest(b, "POST", "activities", { user_id: a.id, type: "challenge", xp: 99, local_date: DAY }), "activity as A");
  denied(await rest(b, "POST", "conversations", { user_id: a.id }), "conversation as A");
  denied(await rest(b, "POST", "reminder_prefs", { user_id: a.id, prefs: {} }), "reminders as A");
  denied(await rest(b, "POST", "messages", { conversation_id: convId, user_id: a.id, role: "user", parts: [] }), "message as A");
});

test("cheer_messages: B never sees A's own AI lines and cannot forge rows for A or a non-AI line", { skip }, async () => {
  await setup();
  const seen = (await rest(b, "GET", "cheer_messages?select=user_id,body")).rows;
  assert.ok(!seen.some((r) => r.user_id === a.id), "B can see A's cheer lines");
  denied(await rest(b, "POST", "cheer_messages", { user_id: a.id, bucket: "low", body: `forged ${b.id}`, source: "ai" }), "cheer as A");
  denied(await rest(b, "POST", "cheer_messages", { user_id: b.id, bucket: "low", body: `preset ${b.id}`, source: "preset" }), "own non-ai cheer");
  denied(await rest(b, "POST", "cheer_messages", { user_id: null, bucket: "low", body: `shared ${b.id}`, source: "ai" }), "shared cheer");
});

// Regression: the messages policy used to check only user_id, so B could write into A's chat by knowing its UUID.
test("another user cannot add a message to A's conversation under their own user_id", { skip }, async () => {
  await setup();
  denied(await rest(b, "POST", "messages", { conversation_id: convId, user_id: b.id, role: "user", parts: [{ type: "text", text: "injected" }] }), "message into A's chat");
});

test("direct writes cannot award absurd XP or store oversized notes", { skip }, async () => {
  await setup();
  denied(await rest(a, "POST", "activities", { user_id: a.id, type: "breathe", xp: 99999, local_date: DAY }), "xp 99999");
  denied(await rest(a, "POST", "mood_checkins", { user_id: a.id, mood: 3, local_date: "2026-11-05", note: "x".repeat(1001) }), "1001-char note");
});

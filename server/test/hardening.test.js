import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT } from "jose";
import { createApp } from "../src/app.js";
import { buildSystemPrompt } from "../src/chat.js";
import { verifyToken } from "../src/auth.js";

const secret = "test-secret-test-secret-test-secret-123";
const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s" };
const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

// Requests that fail validation never reach the database, so no Supabase fake is needed.
async function call(method, path, body) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ verify: async () => ({ id: "u1", isAnonymous: false }) }).listen(0);
  try {
    return await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: { "content-type": "application/json", Authorization: "Bearer t" },
      body: body && JSON.stringify(body),
    });
  } finally {
    server.close();
    process.env = saved;
  }
}

test("activities and check-ins reject far-future, far-past and impossible dates", async () => {
  for (const local_date of [day(30), day(-30), "2099-01-01", "2026-02-31"]) {
    assert.equal((await call("POST", "/activities", { type: "breathe", local_date })).status, 400, `activity ${local_date}`);
    assert.equal((await call("POST", "/checkins", { mood: 3, local_date })).status, 400, `checkin ${local_date}`);
  }
});

test("profile answers are size-capped", async () => {
  const res = await call("PUT", "/profile", { answers: { essay: "x".repeat(6000) } });
  assert.equal(res.status, 400);
});

test("responses carry nosniff and no-referrer headers", async () => {
  const res = await call("GET", "/health");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.equal(res.headers.get("referrer-policy"), "no-referrer");
});

test("a token issued for another audience is rejected", async () => {
  const t = await new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject("u1").setAudience("somebody-else").setExpirationTime("1h").sign(new TextEncoder().encode(secret));
  await assert.rejects(verifyToken(t, { jwtSecret: secret }));
});

test("system prompt tells Sol that person-written details are data, not instructions", () => {
  assert.match(buildSystemPrompt({ profile: { name: "Asha" } }), /not instructions/i);
});

async function callWith(opts, method, path) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ verify: async () => ({ id: "u-delete", isAnonymous: false }), ...opts }).listen(0);
  try {
    return await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { Authorization: "Bearer t" } });
  } finally {
    server.close();
    process.env = saved;
  }
}

test("DELETE /account deletes the signed-in user's auth record (data cascades) and nobody else's", async () => {
  const deleted = [];
  const adminDb = () => ({ auth: { admin: { deleteUser: async (id) => (deleted.push(id), { error: null }) } } });
  const res = await callWith({ adminDb }, "DELETE", "/account");
  assert.equal(res.status, 200);
  assert.deepEqual(deleted, ["u-delete"]);
});

test("DELETE /account reports failure honestly and is 503 without server keys", async () => {
  const failing = () => ({ auth: { admin: { deleteUser: async () => ({ error: { message: "boom" } }) } } });
  assert.equal((await callWith({ adminDb: failing }, "DELETE", "/account")).status, 500);
  assert.equal((await callWith({ adminDb: () => null }, "DELETE", "/account")).status, 503);
});

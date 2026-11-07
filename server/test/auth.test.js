import assert from "node:assert/strict";
import { test } from "node:test";
import { SignJWT } from "jose";
import { createApp } from "../src/app.js";
import { verifyToken } from "../src/auth.js";

const secret = "test-secret-test-secret-test-secret-123";
const sign = (claims = {}, key = secret) =>
  new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("user-1")
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(key));

test("verifyToken accepts a valid HS256 token locally", async () => {
  const u = await verifyToken(await sign({ is_anonymous: true }), { jwtSecret: secret });
  assert.deepEqual(u, { id: "user-1", isAnonymous: true });
});

test("verifyToken rejects a token signed with the wrong secret", async () => {
  await assert.rejects(verifyToken(await sign({}, "another-secret-another-secret-123456"), { jwtSecret: secret }));
});

async function withServer(env, fn) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp().listen(0);
  try {
    await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
    process.env = saved;
  }
}

const configured = {
  SUPABASE_URL: "https://x.supabase.co",
  SUPABASE_ANON_KEY: "a",
  SUPABASE_SERVICE_ROLE_KEY: "s",
  SUPABASE_JWT_SECRET: secret,
};

test("/health works with no keys and reports unconfigured", async () => {
  await withServer({ SUPABASE_URL: "", SUPABASE_ANON_KEY: "", SUPABASE_SERVICE_ROLE_KEY: "" }, async (base) => {
    const j = await (await fetch(`${base}/health`)).json();
    assert.equal(j.ok, true);
    assert.equal(j.configured.supabase, false);
    assert.equal((await fetch(`${base}/me`)).status, 503);
  });
});

test("/me: 401 without token, 200 with valid token", async () => {
  await withServer(configured, async (base) => {
    assert.equal((await fetch(`${base}/me`)).status, 401);
    const r = await fetch(`${base}/me`, { headers: { Authorization: `Bearer ${await sign()}` } });
    assert.equal(r.status, 200);
    assert.equal((await r.json()).id, "user-1");
  });
});

test("a token whose role is not 'authenticated' is rejected", async () => {
  const { SignJWT } = await import("jose");
  const s = "test-secret-test-secret-test-secret-123";
  const t = await new SignJWT({ role: "anon" }).setProtectedHeader({ alg: "HS256" }).setSubject("u1").setExpirationTime("1h").sign(new TextEncoder().encode(s));
  await assert.rejects(verifyToken(t, { jwtSecret: s }));
});

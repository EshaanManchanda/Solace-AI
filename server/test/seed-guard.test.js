import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";

const env = { SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "a", SUPABASE_SERVICE_ROLE_KEY: "s" };

async function seedAs(user) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ verify: async () => user }).listen(0);
  try {
    return await fetch(`http://127.0.0.1:${server.address().port}/seed-demo`, {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: "Bearer t" },
      body: JSON.stringify({ today: "2026-11-06" }),
    });
  } finally {
    server.close();
    process.env = saved;
  }
}

test("seed-demo is refused for real (non-guest) accounts so fake data never lands in them", async () => {
  const res = await seedAs({ id: "real-user", isAnonymous: false });
  assert.equal(res.status, 403);
});

// Fake Supabase client: records inserts/deletes, fails the insert into `failOn` with `code`.
function fakeDb({ failOn, code }) {
  const ops = [];
  const result = (t) => (failOn === t ? { error: { message: "boom", code } } : { data: { id: "conv1" }, error: null });
  const db = {
    ops,
    from: (t) => ({
      select: () => Promise.resolve({ count: 0, error: null }),
      upsert: () => Promise.resolve(result(t)),
      insert: () => Object.assign(Promise.resolve(result(t)), { select: () => ({ single: () => Promise.resolve(result(t)) }) }),
      delete: () => ({ eq: () => (ops.push(t), Promise.resolve({ error: null })) }),
    }),
  };
  return db;
}

async function seedWith(db) {
  const saved = { ...process.env };
  Object.assign(process.env, env);
  const server = createApp({ verify: async () => ({ id: "g1", isAnonymous: true }), userDb: () => db }).listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/seed-demo`, {
      method: "POST",
      headers: { "content-type": "application/json", Authorization: "Bearer t" },
      body: JSON.stringify({ today: "2026-11-06" }),
    });
    return { res, body: await res.json() };
  } finally {
    server.close();
    process.env = saved;
  }
}

test("seed-demo that fails midway rolls back, so a retry can seed again", async () => {
  const db = fakeDb({ failOn: "activities" });
  const { res } = await seedWith(db);
  assert.equal(res.status, 500);
  for (const t of ["mood_checkins", "activities", "conversations"]) assert.ok(db.ops.includes(t), `${t} not cleaned up`);
});

test("seed-demo losing a double-tap race (unique violation) does not delete the winner's rows", async () => {
  const db = fakeDb({ failOn: "mood_checkins", code: "23505" });
  const { res, body } = await seedWith(db);
  assert.equal(res.status, 200);
  assert.equal(body.seeded, false);
  assert.deepEqual(db.ops, []);
});

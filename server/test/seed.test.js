import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDemoSeed } from "../src/seed.js";
import { computeStats } from "../src/stats.js";

test("demo seed gives a 5-day streak that becomes 6 after today's check-in", () => {
  const today = "2026-11-06";
  const s = buildDemoSeed("u1", today);
  assert.equal(computeStats(s.checkins, s.activities, today).streak, 5);
  assert.equal(computeStats([...s.checkins, { local_date: today }], s.activities, today).streak, 6);
  assert.equal(s.conversations.length, 2);
});

test("demo seed dates cross month boundaries correctly", () => {
  const s = buildDemoSeed("u1", "2026-03-02");
  assert.deepEqual(s.checkins.map((c) => c.local_date).slice(-5), ["2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01"]);
});

test("demo seed has enough history (7 check-ins after today) for Sol's Gemini messages, without extending the streak", () => {
  const today = "2026-11-06";
  const s = buildDemoSeed("u1", today);
  assert.ok(s.checkins.length + 1 >= 7);
  assert.ok(!s.checkins.some((c) => c.local_date === "2026-10-31"), "a one-day gap keeps the streak at 5");
});

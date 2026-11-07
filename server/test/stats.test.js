import assert from "node:assert/strict";
import { test } from "node:test";
import { computeStats } from "../src/stats.js";

const c = (...d) => d.map((local_date) => ({ local_date }));

test("5-day streak ending yesterday becomes 6 after checking in today", () => {
  const past = c("2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05");
  assert.equal(computeStats(past, [], "2026-11-06").streak, 5);
  assert.equal(computeStats([...past, ...c("2026-11-06")], [], "2026-11-06").streak, 6);
});

test("streak breaks after a missed day", () => {
  assert.equal(computeStats(c("2026-11-01", "2026-11-02"), [], "2026-11-06").streak, 0);
});

test("activities count toward streak and XP; level rises every 100 XP", () => {
  const s = computeStats(c("2026-11-05"), [{ type: "breathe", local_date: "2026-11-06" }], "2026-11-06");
  assert.equal(s.streak, 2);
  assert.equal(s.xp, 25);
  const ten = Array.from({ length: 10 }, (_, i) => `2026-10-${10 + i}`);
  assert.equal(computeStats(c(...ten), [], "2026-11-06").level, 2);
});

test("month boundary is handled by calendar days", () => {
  assert.equal(computeStats(c("2026-10-31", "2026-11-01"), [], "2026-11-01").streak, 2);
});

test("checkedInToday flag", () => {
  assert.equal(computeStats(c("2026-11-06"), [], "2026-11-06").checkedInToday, true);
  assert.equal(computeStats(c("2026-11-05"), [], "2026-11-06").checkedInToday, false);
});

test("challenges are counted in total and for today (device-local date)", () => {
  const acts = [
    { type: "challenge", local_date: "2026-11-06" },
    { type: "challenge", local_date: "2026-11-06" },
    { type: "challenge", local_date: "2026-11-05" },
    { type: "breathe", local_date: "2026-11-06" },
  ];
  const s = computeStats([], acts, "2026-11-06");
  assert.equal(s.challenges, 3);
  assert.equal(s.challengesToday, 2);
  assert.equal(s.xp, 15 * 3 + 15);
});

test("badges are earned from the best streak, so they survive a broken streak", () => {
  const s = computeStats(c("2026-10-01", "2026-10-02", "2026-10-03"), [{ type: "breathe", local_date: "2026-10-03" }], "2026-11-06");
  assert.equal(s.streak, 0);
  assert.deepEqual(s.badges, ["first_checkin", "streak_3", "first_breath"]);
});

test("streak runs across a year boundary and a leap day", async () => {
  const { computeStats } = await import("../src/stats.js");
  const d = (...l) => l.map((local_date) => ({ local_date }));
  assert.equal(computeStats(d("2026-12-30", "2026-12-31", "2027-01-01"), [], "2027-01-01").streak, 3);
  assert.equal(computeStats(d("2028-02-28", "2028-02-29", "2028-03-01"), [], "2028-03-01").streak, 3);
});

test("empty history, future-dated rows and duplicate days are handled", async () => {
  const { computeStats } = await import("../src/stats.js");
  const empty = computeStats([], [], "2026-11-07");
  assert.deepEqual([empty.streak, empty.xp, empty.level], [0, 0, 1]);
  assert.equal(computeStats([{ local_date: "2026-11-09" }], [], "2026-11-07").streak, 0);
  assert.equal(computeStats([{ local_date: "2026-11-07" }, { local_date: "2026-11-07" }], [], "2026-11-07").streak, 1);
});

test("level rises exactly at 100 XP", async () => {
  const { computeStats } = await import("../src/stats.js");
  const withXp = (xp) => computeStats([], [{ type: "breathe", xp, local_date: "2026-11-07" }], "2026-11-07").level;
  assert.deepEqual([withXp(99), withXp(100), withXp(400)], [1, 2, 5]);
});

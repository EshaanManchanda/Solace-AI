import assert from "node:assert/strict";
import { test } from "node:test";
import { another, forMood, ofDay } from "../src/lib/affirmations.ts";

test("a low mood never gets an upbeat line, a high mood never a heavy one", () => {
  for (const t of forMood(1)) assert.doesNotMatch(t, /proud|celebrate|shine|energy/i, t);
  for (const t of forMood(5)) assert.doesNotMatch(t, /hard day|rest|heavy/i, t);
});

test("every mood (and no mood) has several lines", () => {
  for (const m of [null, 1, 2, 3, 4, 5]) assert.ok(forMood(m).length >= 4, String(m));
});

test("ofDay is stable for a date and moves with the date", () => {
  const l = forMood(3);
  assert.equal(ofDay(l, "2026-11-06"), ofDay(l, "2026-11-06"));
  assert.notEqual(ofDay(l, "2026-11-06"), ofDay(l, "2026-11-07"));
});

test("another never repeats the current line", () => {
  const l = forMood(2);
  for (let i = 0; i < 40; i++) assert.notEqual(another(l, l[0], Math.random), l[0]);
});

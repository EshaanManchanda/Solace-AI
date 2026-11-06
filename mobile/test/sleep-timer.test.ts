import assert from "node:assert/strict";
import { test } from "node:test";
import { clampVolume, fmtRemaining, remainingMs } from "../src/lib/sleep-timer.ts";

test("remaining counts down from an end timestamp, never below zero", () => {
  assert.equal(remainingMs(10_000, 4_000), 6_000);
  assert.equal(remainingMs(10_000, 10_000), 0);
  assert.equal(remainingMs(10_000, 99_000), 0);
});

test("it is based on timestamps, so a long background gap still ends on time", () => {
  const end = 1_000_000 + 15 * 60_000;
  assert.equal(remainingMs(end, 1_000_000 + 20 * 60_000), 0);
});

test("fmtRemaining shows m:ss and rounds up so it never shows 0:00 while running", () => {
  assert.equal(fmtRemaining(15 * 60_000), "15:00");
  assert.equal(fmtRemaining(61_000), "1:01");
  assert.equal(fmtRemaining(500), "0:01");
  assert.equal(fmtRemaining(0), "0:00");
});

test("volume stays between 0 and 1 in tenths", () => {
  assert.equal(clampVolume(0.5, 0.1), 0.6);
  assert.equal(clampVolume(1, 0.1), 1);
  assert.equal(clampVolume(0.1, -0.2), 0);
  assert.equal(clampVolume(0.3, 0.1), 0.4);
});

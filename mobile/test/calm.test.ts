import assert from "node:assert/strict";
import { test } from "node:test";
import { makeDeck } from "../src/lib/memory.ts";
import { elapsed, fmt } from "../src/lib/stopwatch.ts";

test("elapsed adds banked time while running and ignores a backwards clock", () => {
  assert.equal(elapsed(null, 5000, 99999), 5000);
  assert.equal(elapsed(1000, 5000, 3500), 7500);
  assert.equal(elapsed(5000, 0, 4000), 0);
});
test("fmt", () => {
  assert.equal(fmt(0), "0:00.0");
  assert.equal(fmt(65_340), "1:05.3");
  assert.equal(fmt(3_725_900), "1:02:05.9");
});
test("deck has every face exactly twice, unique ids", () => {
  const d = makeDeck(6);
  assert.equal(d.length, 12);
  for (let f = 0; f < 6; f++) assert.equal(d.filter((c) => c.face === f).length, 2);
  assert.equal(new Set(d.map((c) => c.id)).size, 12);
});

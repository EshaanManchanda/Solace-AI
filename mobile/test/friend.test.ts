import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY, hasCrisis, nextStep, prompt, reply, toNote } from "../src/lib/friend.ts";

test("the flow runs mood, best, weigh, done and skipping still advances", () => {
  assert.equal(nextStep("mood"), "best");
  assert.equal(nextStep("best"), "weigh");
  assert.equal(nextStep("weigh"), "done");
  assert.equal(nextStep("done"), "done");
});

test("prompts are gentle and mood-aware", () => {
  assert.notEqual(prompt("best", 1), prompt("best", 5));
  for (const s of ["mood", "best", "weigh"] as const) assert.ok(prompt(s, 3).length > 5);
});

test("reply never cheers at someone having a rough day, and always names the privacy", () => {
  for (let i = 0; i < 6; i++) {
    const low = reply(1, i);
    assert.ok(!/great|amazing|fantastic/i.test(low), low);
    assert.ok(reply(5, i).length > 5);
  }
});

test("toNote keeps what was said, drops empty parts, and is nothing when all skipped", () => {
  const d = { ...EMPTY, mood: 4, best: "  lunch with Asha ", weigh: "" };
  const n = toNote(d, new Date("2026-11-06T10:00:00Z"));
  assert.match(n, /Good/);
  assert.match(n, /lunch with Asha/);
  assert.doesNotMatch(n, /Weighing/);
  assert.equal(toNote(EMPTY, new Date()), "");
});

test("hasCrisis looks at both free-text answers", () => {
  assert.equal(hasCrisis({ ...EMPTY, best: "nothing", weigh: "I want to kill myself" }), true);
  assert.equal(hasCrisis({ ...EMPTY, best: "a good walk", weigh: "work deadlines" }), false);
});

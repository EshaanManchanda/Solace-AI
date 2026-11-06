import assert from "node:assert/strict";
import { test } from "node:test";
import { isCrisis } from "../src/lib/crisis.ts";

// Mirrors server/test/safety.test.js: the private space must behave exactly like the server's safety layer.
test("flags explicit self-harm phrases", () => {
  for (const t of [
    "I want to kill myself",
    "thinking about suicide",
    "I want to die",
    "I'm going to end my life",
    "I don't want to live anymore",
    "I don’t want to live anymore",
    "I have been cutting myself",
    "everyone would be better off without me",
  ])
    assert.equal(isCrisis(t), true, t);
});

test("does not flag everyday idioms", () => {
  for (const t of [
    "I'm dying of embarrassment",
    "this exam will kill me lol",
    "I need to end it with my project",
    "My phone died",
    "I'm so stressed and anxious today",
    "work is killing my vibe",
  ])
    assert.equal(isCrisis(t), false, t);
});

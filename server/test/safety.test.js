import assert from "node:assert/strict";
import { test } from "node:test";
import { isCrisis } from "../src/safety.js";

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

test("flags casual and abbreviated self-harm phrasings", () => {
  for (const t of ["I wanna die", "I just want to die", "I want to just die", "i wish to die", "kms", "I don't want to wake up"])
    assert.equal(isCrisis(t), true, t);
});

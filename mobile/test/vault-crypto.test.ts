import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { KEY_BYTES, newKey, open, seal } from "../src/lib/vault-crypto.ts";

const rand = (n: number) => new Uint8Array(randomBytes(n));

test("newKey is 32 random bytes, different each time", () => {
  const a = newKey(rand);
  assert.equal(a.length, KEY_BYTES);
  assert.notDeepEqual(a, newKey(rand));
});

test("seal then open returns the original text, including unicode and emoji", () => {
  const key = newKey(rand);
  for (const text of ["I felt alone today.", "मुझे अच्छा नहीं लग रहा 😞", "", "a".repeat(5000)]) {
    assert.equal(open(key, seal(key, text, rand)), text);
  }
});

test("the blob contains no plaintext", () => {
  const key = newKey(rand);
  const blob = seal(key, "my secret is the word pineapple", rand);
  assert.ok(!blob.includes("pineapple"));
  assert.ok(!Buffer.from(blob, "base64").toString("latin1").includes("pineapple"));
});

test("the same text encrypts to a different blob each time (fresh nonce)", () => {
  const key = newKey(rand);
  assert.notEqual(seal(key, "same", rand), seal(key, "same", rand));
});

test("a wrong key cannot open it", () => {
  const blob = seal(newKey(rand), "secret", rand);
  assert.equal(open(newKey(rand), blob), null);
});

test("a tampered blob is rejected, not decrypted to garbage", () => {
  const key = newKey(rand);
  const bytes = Buffer.from(seal(key, "secret", rand), "base64");
  bytes[bytes.length - 1] ^= 1;
  assert.equal(open(key, bytes.toString("base64")), null);
});

test("corrupt or unknown-version input returns null instead of throwing", () => {
  const key = newKey(rand);
  assert.equal(open(key, "not base64 !!"), null);
  assert.equal(open(key, ""), null);
  const bytes = Buffer.from(seal(key, "x", rand), "base64");
  bytes[0] = 99;
  assert.equal(open(key, bytes.toString("base64")), null);
});

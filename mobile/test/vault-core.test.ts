import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { createVault, type KV } from "../src/lib/vault-core.ts";

const rand = (n: number) => new Uint8Array(randomBytes(n));
const memory = (): KV & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, get: async (k) => data.get(k) ?? null, set: async (k, v) => void data.set(k, v), del: async (k) => void data.delete(k) };
};
const make = () => {
  const secure = memory();
  const store = memory();
  let t = 0;
  return { secure, store, vault: createVault({ secure, store, rand, now: () => new Date(Date.UTC(2026, 10, 6, 12, 0, t++)) }) };
};

test("add then list returns entries newest first", async () => {
  const { vault } = make();
  await vault.add("first");
  await vault.add("second");
  assert.deepEqual((await vault.list()).map((e) => e.text), ["second", "first"]);
});

test("nothing readable is stored: no plaintext in the data store or the key store", async () => {
  const { vault, store, secure } = make();
  await vault.add("my secret is pineapple");
  const everything = JSON.stringify([...store.data.values(), ...secure.data.values()]);
  assert.ok(!everything.includes("pineapple"));
});

test("the key is created once and reused", async () => {
  const { vault, secure } = make();
  await vault.add("a");
  const k1 = secure.data.get("solace.vault.key");
  await vault.add("b");
  assert.equal(secure.data.get("solace.vault.key"), k1);
});

test("empty or whitespace-only text is rejected; very long text is rejected", async () => {
  const { vault } = make();
  await assert.rejects(vault.add("   "));
  await assert.rejects(vault.add("x".repeat(10_001)));
});

test("remove deletes one entry", async () => {
  const { vault } = make();
  const a = await vault.add("a");
  await vault.add("b");
  await vault.remove(a.id);
  assert.deepEqual((await vault.list()).map((e) => e.text), ["b"]);
});

test("wipe deletes every entry and the key", async () => {
  const { vault, secure } = make();
  await vault.add("a");
  await vault.wipe();
  assert.deepEqual(await vault.list(), []);
  assert.equal(secure.data.size, 0);
});

test("if the key is lost the old entries are unreadable (skipped, no crash) and new ones still work", async () => {
  const { vault, secure } = make();
  await vault.add("old");
  secure.data.clear();
  assert.deepEqual(await vault.list(), []);
  await vault.add("new");
  assert.deepEqual((await vault.list()).map((e) => e.text), ["new"]);
});

test("concurrent adds are all kept", async () => {
  const { vault } = make();
  await Promise.all(["a", "b", "c", "d"].map((t) => vault.add(t)));
  assert.equal((await vault.list()).length, 4);
});

test("a corrupted data store reads as empty instead of crashing", async () => {
  const { vault, store } = make();
  store.data.set("solace.vault.v1", "{not json");
  assert.deepEqual(await vault.list(), []);
});

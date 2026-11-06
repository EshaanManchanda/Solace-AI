import { keyFromString, keyToString, newKey, open, type RandomBytes, seal } from "./vault-crypto.ts";

// The private space's storage logic, with the key store and data store injected (SecureStore + AsyncStorage on the phone, memory in tests).
// Nothing here touches the network. Only an entry's id and time are stored in the clear; the text is sealed.
export type KV = { get(k: string): Promise<string | null>; set(k: string, v: string): Promise<void>; del(k: string): Promise<void> };
export type Entry = { id: string; at: string; text: string };
type Stored = { id: string; at: string; blob: string };

const KEY = "solace.vault.key";
const DATA = "solace.vault.v1";
export const MAX_ENTRY_CHARS = 10_000;

export function createVault({ secure, store, rand, now = () => new Date() }: { secure: KV; store: KV; rand: RandomBytes; now?: () => Date }) {
  let queue: Promise<unknown> = Promise.resolve(); // read-modify-write steps run one at a time so concurrent adds are not lost
  const serial = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.catch(() => {});
    return run;
  };

  /** Reading never creates a key; only add() does. */
  async function key(create = false) {
    const saved = await secure.get(KEY);
    if (saved) return keyFromString(saved);
    if (!create) return null;
    const k = newKey(rand);
    await secure.set(KEY, keyToString(k));
    return k;
  }
  async function load(): Promise<Stored[]> {
    try {
      const raw = await store.get(DATA);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return []; // corrupted data reads as empty rather than crashing the screen
    }
  }
  const save = (rows: Stored[]) => store.set(DATA, JSON.stringify(rows));

  return {
    /** Newest first. Entries that cannot be opened (key lost or data altered) are skipped. */
    async list(): Promise<Entry[]> {
      const k = await key();
      if (!k) return [];
      return (await load())
        .map((r) => ({ id: r.id, at: r.at, text: open(k, r.blob) }))
        .filter((e): e is Entry => e.text !== null)
        .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
    },
    add(text: string): Promise<Entry> {
      const t = text.trim();
      if (!t || t.length > MAX_ENTRY_CHARS) return Promise.reject(new Error("invalid entry"));
      return serial(async () => {
        const k = (await key(true))!;
        const id = Array.from(rand(8), (b) => b.toString(16).padStart(2, "0")).join("");
        const at = now().toISOString();
        await save([...(await load()), { id, at, blob: seal(k, t, rand) }]);
        return { id, at, text: t };
      });
    },
    remove: (id: string) => serial(async () => save((await load()).filter((r) => r.id !== id))),
    wipe: () => serial(async () => { await store.del(DATA); await secure.del(KEY); }),
  };
}

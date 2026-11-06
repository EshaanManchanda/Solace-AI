import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { bytesToUtf8, utf8ToBytes } from "@noble/ciphers/utils.js";

// Pure crypto for the private space. No React Native imports and no network: randomness is passed in so it runs under node --test.
// Blob layout: [version(1)] [nonce(24)] [XChaCha20-Poly1305 ciphertext + 16-byte tag], base64. A wrong key or any changed byte fails to open.
export type RandomBytes = (n: number) => Uint8Array;

const VERSION = 1;
export const KEY_BYTES = 32;
const NONCE_BYTES = 24;

const toB64 = (b: Uint8Array) => btoa(Array.from(b, (c) => String.fromCharCode(c)).join(""));
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const newKey = (rand: RandomBytes) => rand(KEY_BYTES);
export const keyToString = toB64;
export const keyFromString = fromB64;

export function seal(key: Uint8Array, text: string, rand: RandomBytes): string {
  const nonce = rand(NONCE_BYTES);
  const ct = xchacha20poly1305(key, nonce).encrypt(utf8ToBytes(text));
  const out = new Uint8Array(1 + NONCE_BYTES + ct.length);
  out[0] = VERSION;
  out.set(nonce, 1);
  out.set(ct, 1 + NONCE_BYTES);
  return toB64(out);
}

/** The text, or null if the key is wrong, the blob was altered, or it is not a blob at all. */
export function open(key: Uint8Array, blob: string): string | null {
  try {
    const b = fromB64(blob);
    if (b[0] !== VERSION || b.length < 1 + NONCE_BYTES + 16) return null;
    return bytesToUtf8(xchacha20poly1305(key, b.slice(1, 1 + NONCE_BYTES)).decrypt(b.slice(1 + NONCE_BYTES)));
  } catch {
    return null;
  }
}

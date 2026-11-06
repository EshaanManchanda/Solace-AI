# Plan: Sol as a private friend (encrypted on-device space + daily "how was your day")

Decisions (user, 2026-11-06): inside the private space Sol replies with LOCAL scripted warmth only; each entry has an opt-in "Ask Sol about this" that sends just that entry to Gemini after a clear warning. Build this before the Calm toolkit.

## Primary goal
A user can tell Sol anything, in a space that is encrypted on their phone and demonstrably never sent anywhere, and Sol checks in on them like a friend ("How was your day?") without ever needing that text to leave the device.

## Honest limits (shown in the app, not hidden)
- Only on this phone: no backup. Uninstalling the app or losing the phone loses it. That is the price of the promise.
- Anyone who can unlock the phone AND open the app can read it, unless the optional app lock (biometric/PIN) is on.
- Sol's normal chat (and "Ask Sol about this") goes to Google Gemini. The private space never does by itself.
- Web builds do not get the private space (no secure key storage); show a short message instead.

## Design
- Key: random 32 bytes from `expo-crypto`, stored once in `expo-secure-store` (Android Keystore / iOS Keychain). Never in AsyncStorage, never sent.
- Cipher: XChaCha20-Poly1305 from `@noble/ciphers` (pure JS, audited, works in Expo Go). Per-entry random 24-byte nonce; blob = version byte + nonce + ciphertext, base64. Tampering fails to decrypt.
- Storage: AsyncStorage key `solace.vault.v1` = list of `{id, at, blob}`; only id and timestamp are plaintext.
- Testability: crypto functions take the random-bytes source as a parameter, so `node --test` runs them without React Native.
- Local crisis check: port the self-harm regex list from server/src/safety.js; if matched, the private space shows the Tele-MANAS 14416 card locally (duty of care even when private).

## Phases (vertical slices, each shippable)
### V1 Crypto + vault core (test-first)
`mobile/src/lib/vault-crypto.ts` (seal/open/key helpers, injectable randomness) + `vault.ts` (list/add/get/remove/wipe on top of SecureStore + AsyncStorage). Tests in `mobile/test/vault-crypto.test.ts` (`node --test`): round trip, wrong key fails, tampered blob fails, nonces differ for equal text, unicode/emoji.
Verify: tests pass, tsc clean.

### V2 Private space screen
`/private` stack route, entry from Me ("Private space") and a Home link. List (date + first words, decrypted on open), compose, delete, "Delete everything". Banner: "Only on this phone. Encrypted. Sol can't read this." Loading/empty/error states, reduced motion, a11y labels.
Verify: write an entry, reload, it persists; AsyncStorage content is ciphertext (no plaintext substring).

### V3 Sol the friend (daily check-in chat, local)
`/friend` route: scripted, tested state machine (`lib/friend.ts`): how was your day (mood faces) -> best part -> anything weighing on you -> "Keep this private" (saves to vault) / "Talk to Sol" / "Done". Sol's replies are templates keyed on the mood and emotion words. Home shows an evening "How was your day?" card entry.
Verify: node tests for the state machine; screenshots of the flow; no network calls during the flow.

### V4 Opt-in share to Gemini
Entry menu "Ask Sol about this" with a warning dialog ("This text will be sent to Google Gemini to write a reply. Continue?"). On confirm, start a normal conversation seeded with that text (reuse `startChat` in lib/chat.ts). Default is always "No".
Verify: dialog appears; cancel sends nothing.

### V5 Daily nudge
Reminders: new "Evening chat" row, default 20:00, deep-links to `/friend` (reuse the notifications deep-link mechanism).

### V6 Privacy verification
Automated: in a browser/native run, capture all network requests while writing and reading vault entries and assert none carry the entry text. Grep that `vault` modules import no `api`/`fetch`. Review copy for honesty. Optional app lock (`expo-local-authentication`) if time.

## Cut line
Never cut: V1, V2, the honest-limits copy, the local crisis check. Cut first: V5, then app lock, then V4.

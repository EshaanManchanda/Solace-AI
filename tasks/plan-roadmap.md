# Plan: Solace roadmap implementation (from COMPETITORS.md, claude-mem make-plan format)

## Context
COMPETITORS.md (commit b4b3d46) ends with a three-bucket roadmap (before 10 Nov, next 1-2 months, later). The user wants that turned into a phase-by-phase implementation plan in the claude-mem `make-plan` format: a primary goal, Phase 0 documentation discovery, and for each phase what to build, which docs and patterns to copy, a verification checklist, anti-pattern guards, and a "how this serves the goal" line.

On approval I write this plan to `tasks/plan-roadmap.md` (not `tasks/plan.md`, which belongs to earlier work), add one unchecked line per phase to `tasks/todo.md` under a "Roadmap" heading that points to the existing V/C/H items instead of duplicating them, and commit. No app code changes in this step.

## Primary goal
Close the gaps competitors are praised for (a friend who checks in, calm audio, mood insights, the user's own language, an app lock) without breaking the one promise none of them keep: private notes never leave the phone. Phases 1-5 have to be demo-ready by the feature freeze, Mon 9 Nov 2 PM.

---

## Phase 0: Documentation discovery (always first, each new session)
**How this serves the primary goal:** every later phase uses an Expo SDK 57 module. Guessing their APIs breaks the build on the night before freeze.

Before coding each phase, read the official docs for that phase's module (Expo SDK 57 pages, via the expo skills or docs.expo.dev) and write an "Allowed APIs" note at the top of the phase's commit:
- `expo-audio`: `createAudioPlayer`, `player.loop`, `volume`, `play/pause`, `setAudioModeAsync({ shouldPlayInBackground })`. Phases 3 and 4.
- `expo-localization`: `getLocales()[0].languageCode` (already installed, unused). Phase 6.
- `expo-local-authentication`: `hasHardwareAsync`, `isEnrolledAsync`, `authenticateAsync`. Phase 9. Not installed yet: `npx expo install`.
- `expo-file-system` (new `File`/`Paths` API in SDK 57) and `expo-sharing` `shareAsync`. Phase 10.
- `expo-splash-screen` and `app.json` `splash`/`icon`/`adaptiveIcon` keys. Phase 4.

Patterns already in the repo to copy, not reinvent:
- UI primitives: `mobile/src/components/ui.tsx` (Button, Chip, PressScale, Skeleton, rise, success, Confetti); the orb: `components/sol.tsx`.
- Sound: `mobile/src/lib/sound.ts` (cached players, mute pref, rejections caught on web).
- Private storage: `mobile/src/lib/vault-core.ts` (injected KV, tested under `node --test`) and `vault.ts`.
- Crisis check: `mobile/src/lib/crisis.ts` and `server/src/safety.js`.
- Gated Gemini generation: `server/src/cheers.js` (consent, minimum check-ins, crisis-note gate, once per period, strict parser, in-flight map) and its in-memory-store tests `server/test/cheers.test.js`.
- Screen states: `mobile/src/app/(tabs)/home.tsx` (skeleton, offline retry card).

**Anti-pattern guards:** no API used without a doc citation. No new dependency where an installed one or ~20 lines does the job (no i18next, no chart library, no audio library).

---

## Bucket A: before the freeze (Mon 9 Nov 2 PM)

### Phase 1: Private friend chat ("How was your day?")
**How this serves the primary goal:** Replika's strength (a friend who checks in), delivered with Solace's privacy promise. This is the demo's headline moment.

- **Build:** tasks V3-V5 exactly as written in `tasks/plan-vault.md`. V3: `/friend` screen with a scripted state machine in `lib/friend.ts` (pure, tested), answers saved to the vault, a Home entry card. V4: opt-in "Ask Sol about this" behind a warning dialog, reusing `startChat` in `lib/chat.ts`. V5: an 8 PM "Evening chat" reminder that deep-links to `/friend`.
- **Copy from:** `app/private.tsx` (composer, crisis card, local replies), `vault-core.ts`, the reminder scheduling in `app/reminders.tsx`.
- **Verify:** `npm test` covers the friend state machine (every path ends with a save or a skip; crisis text shows CrisisCard). Rerun the CDP privacy check (`vault-e2e.mjs` pattern): friend answers appear in no request URL or body unless "Ask Sol" was confirmed. tsc clean; Android export bundles.
- **Guards:** the friend's replies stay fixed local lines with no network call. "Ask Sol" sends only the one note the user picked, never the whole vault.

### Phase 2: Mood-matched affirmations
**How this serves the primary goal:** replaces a static card that reads as generic. Matching is computed on the phone, and a kept line goes into the private vault.

- **Build:** option 3 from the earlier discussion. Group the affirmations by `isLow(mood)` buckets (`lib/cheers.ts`); add an "Another one" chip (`pick(list, avoid)`) and "Keep this", which calls `vault.add`. Keep the local-date day index.
- **Copy from:** the cheer picking in `home.tsx`; `Chip` from `ui.tsx`.
- **Verify:** one `node --test` for the bucket picker (low mood never gets a high-energy line). Screenshot Home at moods 1 and 5.
- **Guards:** no new server route; the affirmations ship in the app.

### Phase 3: Calm hub + nature sounds
**How this serves the primary goal:** the largest content gap against Calm and Headspace, closed with offline synthesized audio and no licensing.

- **Build:** tasks C1-C2 in `tasks/plan-calm.md`: a Calm hub with a Home tile, and six looping sounds (Rain, Ocean waves, Forest wind, Stream, Night crickets, Campfire) generated by extending `scripts/gen-sounds.mjs`, plus a volume control and a sleep timer.
- **Copy from:** `lib/sound.ts` (player cache, mute pref); `gen-sounds.mjs` (WAV writer).
- **Verify:** each loop has no audible click at its seam (crossfade the ends in the generator); the timer stops playback (a unit test on the timer logic); a real-phone listen.
- **Guards:** loops stay short (≤10 s each, mono, low sample rate) to keep the APK small. Nothing autoplays.

### Phase 4: Meditation timer (cut first if time is short)
**How this serves the primary goal:** gives the sounds a purpose (a timed sit with a closing chime).
- **Build:** C3 from `plan-calm.md`. Stopwatch (C4) and games (C5-C6) stay deferred.
- **Verify:** unit-test the timer; under reduced motion the orb stays still.

### Phase 5: Native multicolour splash/icon, polish, ship
**How this serves the primary goal:** first impressions in the video, and judges can install the APK.

- **Build:** render the mood-orb SVG in the five mood colours to `assets/splash-icon.png`, `icon.png` and `adaptive-icon.png` using the existing headless-Chrome CDP screenshot harness (no `sharp`). Finish H4 from `tasks/plan-home.md` (Me loading and error states, `activeThumbColor` on web Switch, shorter preview label). Re-run `supabase/schema.sql` on the cloud project. Real-phone pass in Expo Go, then the EAS preview APK (the user logs in).
- **Verify:** `app.json` paths resolve (`npx expo config`); the APK opens on a phone with the new icon; the demo user sees the cheers presets from the cloud database.
- **Guards:** no icon transparency on Android adaptive icons; keep `backgroundColor` set to cream.

### Checkpoint A (Mon 9 Nov, before 2 PM)
`cd server && node --test`, `cd mobile && npm test`, `npx tsc --noEmit`, Android export, re-run design-is on Home, demo walkthrough recorded once. Anything not green by noon is cut, in reverse phase order (4, then parts of 3).

---

## Bucket B: next 1-2 months (after the hackathon)

### Phase 6: Hindi (plus one more regional language)
**How this serves the primary goal:** the biggest reach gap in India; Amaha is the only competitor here that does it well.
- **Build:** `mobile/src/lib/i18n.ts` with flat `en`/`hi` string maps and `t(key)`, using the language from `expo-localization` with a Me-tab override persisted like `K_SOUND`. Move strings screen by screen. The server takes a `lang` field on `/chat` and `/cheers` and adds "Reply in Hindi" to the system prompt; cheer presets get a `lang` column. Extend the crisis regexes with Hindi and Hinglish phrases, test-first.
- **Verify:** a test that every `en` key exists in `hi`; safety tests for Hindi crisis phrases; screenshots in `hi`.
- **Guards:** no i18next. Crisis copy and helplines are translated and reviewed by a fluent speaker before shipping.

### Phase 7: On-device mood insights
**How this serves the primary goal:** Daylio's strength (correlations), computed on the phone.
- **Build:** a pure `lib/insights.ts` (average mood by weekday, emotion pairs, a "better on days with X" note once there are 14 or more check-ins) fed by the existing `/checkins?days=60`. Shown as a Journey section with plain bars (Views).
- **Verify:** `node --test` with fixed fixtures; empty state below the threshold.
- **Guards:** no causal wording ("you tend to…", not "X makes you…").

### Phase 8: Weekly opt-in AI reflection
**How this serves the primary goal:** Rosebud's retention feature without sending private notes. It uses check-ins only and requires consent.
- **Build:** `server/src/reflection.js` cloned from the cheers gating (memory_consent, ≥5 check-ins that week, crisis-note gate, once per ISO week, strict parser). A `reflections` table with RLS (own rows only). A Journey card.
- **Verify:** server tests first (gates, parser, once-per-week); an end-to-end run against the local docker stack.
- **Guards:** never reads vault data; labelled "Written by Sol".

### Phase 9: App lock for the private space
**How this serves the primary goal:** closes the "anyone who can unlock the phone" risk named in COMPETITORS.md §8.
- **Build:** `authenticateAsync` gate on `/private` and `/friend` (opt-in toggle in Me), falling back to the device passcode; re-lock when the app goes to the background (AppState).
- **Verify:** a manual check on a phone with and without biometrics enrolled; on web, the gate is hidden.

### Phase 10: Data export
**How this serves the primary goal:** user ownership, an expectation Daylio and others meet.
- **Build:** export check-ins as CSV via `File` + `shareAsync`. Private notes export only after the app lock passes, with a warning that the file is unencrypted.
- **Verify:** a CSV round-trip unit test; open the file on a phone.

### Checkpoint B
All suites green; the privacy CDP check still shows no vault text leaving the device; re-run design-is.

---

## Final phase: Verification (run at Checkpoints A and B)
**How this serves the primary goal:** proves the privacy promise and the build survived every phase.
1. Every new module API matches its Phase 0 doc citation; grep for APIs that don't exist (for example `Audio.Sound` from the old expo-av).
2. Grep that `lib/vault*.ts`, `lib/friend.ts` and `lib/insights.ts` never import `lib/api`.
3. `cd server && node --test`, `cd mobile && npm test`, `npx tsc --noEmit`, `CI=1 npx expo export -p android`.
4. The CDP privacy e2e (pattern: scratchpad `vault-e2e.mjs`), plus a real-phone pass.

## Not now
Encrypted passphrase backup · licensed meditation/sleep library · therapist directory or partner handoff · clinical advisory review · voice mode · widgets · stopwatch and calm games (C4-C6). These get re-planned after Checkpoint B.

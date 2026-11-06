# Plan: Calm toolkit (nature sounds, meditation timer, stopwatch, mini games)

## Primary goal
A user who feels stressed or restless can open one "Calm" screen and, within two taps, start a nature soundscape, a quiet meditation, or a gentle game that trains focus and memory, with nothing timed against them and nothing that scores them harshly.

Scope warning: none of this is in the core cut line (AI chat, check-in, breathing, reminders, demo account, video). Feature freeze is Mon 9 Nov 2 PM. Build in the order below and stop when time runs out; each piece ships on its own.

## Phase 1: Calm hub + Home entry (S)
**How this serves the goal:** one obvious door to everything else.
- New stack route `mobile/src/app/calm.tsx`: header "Calm", four cards (Sounds, Meditate, Stopwatch, Games). Reuse `PressScale`, `Icon` (add `music`, `timer`, `clock`, `game` paths to components/icons.tsx), `rise` stagger.
- Home: add a "Calm" tile (tiles go back to a 2x2 grid since the suggestion card hides one of the 4 others).
- Verify: 390 px screenshots; tap Home -> Calm -> each card.

## Phase 2: Nature sounds (M)
**How this serves the goal:** the most requested calming tool, and the one with the biggest "wow" in the video.
- List the user picks from: Rain, Ocean waves, Forest wind, Stream, Night crickets, Campfire. One plays at a time; tap again to stop.
- Audio: our own synthesized seamless loops from `scripts/gen-sounds.mjs` (filtered noise + slow modulation, 8 kHz mono ~10 s, ~160 KB each, about 1 MB total). `createAudioPlayer(src)` with `loop = true`; the player is created once per sound (same helper pattern as lib/sound.ts).
- Controls: volume slider (plain buttons -/+ if no slider dependency), sleep timer (15/30/60 min/off), orb tints with the sound's colour.
- Honest label: "Synthesized ambience". Swap in real CC0 recordings later by dropping files into assets/sounds and updating one list (needs files from you).
- Anti-patterns: expo-av; creating players per render; playing when the screen unmounts (stop in cleanup).
- Verify: tsc, android export bundles the loops, loop seam has no click (check WAV start/end sample values in the generator), phone listen.

## Phase 3: Meditation timer (M)
**How this serves the goal:** a quiet, guided stretch of time, not a stopwatch.
- Presets 1 / 3 / 5 / 10 min, optional soundscape from Phase 2, soft bell at start and end (existing `chime`), Sol orb slowly breathing as the only visual, big remaining-time text, End early button.
- Reduced motion: static orb. Screen-reader: announce start and end only (no per-second chatter).
- Not in v1: XP (activities table only allows breathe/affirmation/reflection; adding `meditate` needs a schema change, so ask first).
- Verify: timer uses end timestamp (`Date.now()`), not a counting interval, so backgrounding does not drift.

## Phase 4: Stopwatch (S)
**How this serves the goal:** simple utility that fits the calm toolkit.
- Start/Pause/Reset and Lap list; tabular numerals (`fontVariant`), updated with `requestAnimationFrame`/100 ms tick from a start timestamp; large touch targets; laps stored in state only.
- Verify: pause/resume accuracy test as a pure function (`elapsed(startedAt, pausedTotal, now)`) with a node test.

## Phase 5: Two gentle games (M, first to cut)
**How this serves the goal:** light practice of attention and working memory without pressure.
- Memory pairs: 3x4 soft cards (tokens only, vector icons not emoji), no timer, "Nice!" haptic + `chime` on a match, finishing shows moves and a calm message.
- Glow sequence: 4 orbs light in a growing pattern with soft tones; repeating it right adds one step; a miss just replays gently (no game over). Best length kept locally in AsyncStorage.
- Pure game logic (deck shuffle, sequence check) gets node tests.
- Verify: reduced motion shows the pattern with opacity only; sounds respect the Sounds switch.

## Phase 6: Verification
- `npx tsc --noEmit`; `node --test` (server + new logic tests); `CI=1 npx expo export -p android`; grep for raw hex and `expo-av`.
- Re-run design-is; check the new screens against the rubric (#8 states, #10 restraint).
- Device pass in Expo Go: sounds, sleep timer, timer in background, games.

## Cut line
Never cut: Phase 1, Phase 2. Cut first: Phase 5, then Phase 4. Background playback (sound while the phone is locked) is out of scope: it needs the audio config plugin and a rebuilt APK.

# Plan: Home redesign + sound and motion polish

## Primary goal
Opening Solace shows a calm Home with one obvious next action, honest data (never invented numbers), and gentle sound and motion that make a check-in feel rewarding, without ever being noisy or inaccessible.

Source: DESIGN-IS-2026-11-06-r2 (18/30; gaps #8, #9, #10). Preserve list: tokens, Sol orb, ui.tsx primitives + the cssInterop registration, check-in and breathe flows, honesty copy, Home->/resources routing, 5->6 streak demo path.

## Phase 0: Documentation discovery (done)
**How this serves the goal:** it stops us building on APIs that don't exist.

Allowed APIs (sources: docs.expo.dev/versions/latest/sdk/audio, docs.swmansion.com Reanimated docs; export presence verified in node_modules/react-native-reanimated):
- Audio: `npx expo install expo-audio` (picks the SDK 57-compatible version; the docs page itself targets SDK 58). `useAudioPlayer(require("..."))`, `player.volume = 0..1`, `player.seekTo(0); player.play()`, `setAudioModeAsync({ playsInSilentMode })`. Works in Expo Go and web.
- Reanimated 4.5 (installed): `withSequence`, `withRepeat(anim, reps, reverse)`, `withDelay`, `withTiming`, `withSpring`, `interpolate`, `useReducedMotion`, `Keyframe`, `FadeInUp`, `BounceIn`, `ZoomIn`, `.reduceMotion(ReduceMotion.System)`.
- Not installed, so do not use: `expo-av`, `lottie-react-native`, `expo-linear-gradient`, `react-native-gesture-handler`.

Anti-patterns:
- `Audio.Sound` / `expo-av` (the old module).
- `withRepeat(..., reverse=true)` around `withSequence`: the docs say it doesn't work.
- `.duration()`/`.delay()` combined with `.springify()`: time modifiers are ignored.
- Creating a player inside a render path or per tap.
- Mutating a shared value inside `useAnimatedStyle`.
- Downloaded sound files (licensing). Synthesize our own.

## Phase 1: Home structure and honest states
**How this serves the goal:** removes the duplicate actions and fake zeros, so the screen shows one clear next step and only real data.

Implement (home.tsx; reuse `Skeleton`, `Button`, `PressScale`, `DemoPill`, `rise`, `startChat` from lib/chat):
1. Keep the SOL SUGGESTS card as the one primary action. The tile grid shows only the 3 other actions (filter out `tip.to`).
2. Stats card: while loading show `<Skeleton>`; on error show a short card "Can't load your progress" with `<Button variant="soft" label="Try again">` that re-runs the fetch. Delete the zeroed fallback at home.tsx:73.
3. Lead with the streak ("5-day streak", singular and plural correct); level/XP becomes one muted line ("Level 2 · 120 XP").
Verify: CDP screenshot at 390 px in loading, offline, and online (`docker compose up`) states; no "0 XP" shown on failure.
Guard: don't touch the demo path (/seed-demo, DemoPill).

## Phase 2: Sound system (restrained, optional, silent-respecting)
**How this serves the goal:** sound gives check-in and breathing a rewarding feel; it stays off in silent mode and can be muted, so it never intrudes.

1. `cd mobile && npx expo install expo-audio`, then confirm `useAudioPlayer` / `setAudioModeAsync` exist in the installed `build/*.d.ts` before writing code.
2. `scripts/gen-sounds.mjs`: synthesize 4 short original WAVs (16-bit, mono, <60 KB each) into `mobile/assets/sounds/`: `tap` (soft click), `chime` (two-note success), `streak` (rising 3-note), `breathe` (soft sine swell, ~4 s). No third-party audio.
3. `src/lib/sound.ts`: `playSound(name)`; one player per sound created once (module-level `createAudioPlayer`, never per call); `seekTo(0)` then `play()`; volume 0.4; `setAudioModeAsync({ playsInSilentMode: false })`; a `soundOn` flag persisted in AsyncStorage (key `K_SOUND`, default on).
4. Wire in: `success()` in ui.tsx also plays `chime`; check-in saved with streak increase plays `streak`; breathe inhale/exhale plays `breathe`; Primary `Button` press plays `tap` (very quiet).
5. Me tab: "Sound" row with Switch (thumbColor from tokens).
Verify: tsc; app boots with sound off; Expo Go on a phone (the user listens; I can't). Sizes of the WAVs.
Guard: no audio on Home mount; nothing autoplays.

## Phase 3: Motion effects (all gated by reduced motion)
**How this serves the goal:** small, purposeful motion makes progress feel alive; gating keeps it accessible and calm.

All with `useReducedMotion()` (already used in ui.tsx, sol.tsx):
1. Streak flame: gentle flicker with `withRepeat(withSequence(withTiming(1.08), withTiming(1)), -1)` (infinite repeat; not `reverse`).
2. Streak/XP number change: short count-up (state stepped with `setInterval`, 12 steps, cancel on unmount); XP bar already springs.
3. Check-in success and streak increase: a light confetti burst of ~12 `Animated.View` dots using `Keyframe` entering (sage/peach tokens), paired with `success()` haptic and the `streak` sound.
4. Sol orb: slow idle "breathing" scale on Home only (not on other screens), plus a hop on celebrate (already exists).
5. Tiles and cards: keep `rise` stagger; add a subtle press glow via existing `PressScale`.
Verify: screenshots with reduced motion on and off; no animation runs when `useReducedMotion()` is true.
Guard: no looping animation on screens other than Home flame and orb; cap confetti at 12 views.

## Phase 4: Me states and small polish
**How this serves the goal:** fixes the last thoroughness and polish gaps from the audit.
1. Me: skeleton while the profile loads; inline error plus revert message when the memory toggle fails; Switch `thumbColor` from tokens (also reminders.tsx).
2. Reminders preview button: shorter label "Send preview notification", centered text.
Verify: screenshot of Me and Reminders at 390 px.

## Phase 5: Verification
**How this serves the goal:** proves the redesign works and nothing in the Preserve list regressed.
- `cd mobile && npx tsc --noEmit`; `cd server && node --test` (26 pass); `CI=1 npx expo export -p android --output-dir $TEMP/x`.
- Greps (all 0): raw hex outside tokens.ts/sol.tsx, `expo-av`, `text-[10px]`.
- Re-run design-is; target >= 22/30 (#8 and #10 up).
- Device pass in Expo Go by the user: sound, haptics, confetti, reduced motion.

## Cut line (feature freeze Mon 9 Nov 2 PM)
Cut first: confetti, count-up, Sol idle breathing. Never cut: Phase 1 (honest states, one action), the sound mute switch, reduced-motion gating.

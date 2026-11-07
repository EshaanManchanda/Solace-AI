# Plan: Home declutter (from DESIGN-IS-2026-11-07)

## Primary goal
Opening Solace shows a calm Home: your streak, one thing Sol suggests, and a few doors. Nothing loops or asks for explanation while you read.

## Phase 0: Facts (discovered, no further research needed)
**How this serves the goal:** it stops us inventing things that already exist.
- Journey already shows level and XP (`journey.tsx:97-98`), so removing them from Home loses nothing.
- Reuse only `ui.tsx` (`PressScale`, `Skeleton`, `Chip`, `rise`) and `sol.tsx`. No new primitives.
- `Flame` (home.tsx:63-72) and `useCountUp` (home.tsx:75-87) are the loops to tame; both already honour `useReducedMotion`.
- Me already hides the switch until `memory !== null` (me.tsx:32); the gap is only a visible loading hint.
- Web focus ring is unverified; check in the browser before writing any code.
- Anti-patterns: no dark mode, no new components, no edits to Chat/Breathe/Check-in/Journey.

## Phase 1: Trim Home blocks
**How this serves the goal:** fewer competing blocks is the calm.
1. Delete the "Level N · X XP" line, `XpBar` usage and the challenges line from the hero card (home.tsx:~203-211). Keep the streak. Remove now-unused `XpBar`, `xpN`, `Stats.challenges*` reads.
2. Remove the separate affirmation card (home.tsx:~240-249). Move the affirmation (with "Another one" / "Keep this") to the top of the Calm tab (`(tabs)/calm.tsx`), copying the same JSX and `forMood/ofDay/another` imports. Drop now-unused Home imports.
3. Verify: `cd mobile && npx tsc --noEmit`; grep Home for `XpBar|xpN|affirm` returns nothing.

## Phase 2: Animate once
**How this serves the goal:** nothing should loop while the user reads.
1. `Flame`: run the three-step sequence once (drop `withRepeat`, `-1`), static afterwards.
2. `useCountUp`: only count on the first mount per app session (module-level `let counted = false`), later focuses show the value directly.
3. Verify: browser snapshot twice 3 s apart shows the same flame transform; switching tabs and back does not recount.

## Phase 3: Me loading hint and focus
**How this serves the goal:** honest, finished edges.
1. Me: while `memory === null && !memoryFailed`, render a `Skeleton` in place of the switch row (the existing retry path stays).
2. Browser-check keyboard Tab on Home/Me. Only if no visible focus ring appears, add `focus:` outline via NativeWind on `PressScale`/`Button` in ui.tsx. Otherwise skip.

## Phase 4: Real-phone privacy check (user)
**How this serves the goal:** the video must not claim "stays on this phone" unverified.
- Install the APK; write a friend-chat note; confirm no network request carries it and it survives restart (todo V6). Tick V6 in tasks/todo.md.

## Final verification
- `cd server && node --test` green; `cd mobile && npx tsc --noEmit`; `CI=1 npx expo export -p android --output-dir $TEMP/x`.
- Home fits roughly one screen on a 6" viewport (browser at 390x844) with hero, Sol card, tiles.
- One commit per phase. Done before Mon 9 Nov 2 PM; re-record video only if Home visuals changed.

## Not now
Dark mode, bundle-size measurement, Hindi, redesigning other tabs.

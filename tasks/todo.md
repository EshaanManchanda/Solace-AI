# Solace AI: task list (details in tasks/plan.md)
Deadline: Tue 10 Nov 11:59 AM. Feature freeze: Mon 2 PM.

## Phase 0: Foundation (Fri)
- [x] T1 Scaffold Expo app (with-router-ai), tokens/fonts, 4-tab shell, Sol mascot
- [x] T2 (code done; needs your keys, schema run, Render deploy) Express server + Supabase schema (local_date), jose auth, /health, deploy to Render; disable Confirm Email, enable Anonymous sign-ins
- [ ] T2.5 First EAS preview APK; verify solace:// deep link + 5 s test notification
- [ ] Checkpoint A

## Phase 1: First run + AI core (Sat)
- [x] T3 Splash (+/health warm-up) + onboarding
- [x] T4 (code done; needs Supabase keys to test) Auth: email, Guest, Demo account + /seed-demo + profile
- [x] T8 Sol AI chat (streaming, 60-min timebox, persisted)
- [ ] Checkpoint B

## Phase 2: Daily loop (Sat night - Sun)
- [x] T5 Mood check-in (upsert on local_date)
- [x] T7 Breathe (4 cycles, haptics, XP)
- [x] T6 Home dashboard (/stats: level, XP, streak)
- [x] T9 Chat history (view/continue/new/delete)
- [x] T10 Tool cards + two-layer safety (verified live with Gemini; crisis path verified)
- [ ] Checkpoint C

## Phase 3: Retention + ship (Mon)
- [x] T11 Reminders + "Send test nudge (5 s)"
- [x] T12 Journey (7-day mood pills) + Resources
- [~] T13 Polish pass (code-level done: tab icons, app icon+splash, 1-tap chat, Android keyboard, sign-up edge case; device pass pending)
- [x] T13a Fix Reanimated className styling (Animated.View/Text registered with NativeWind in ui.tsx); web verified at 390 px on Home, Sign-in, Journey, Breathe, Check-in. Still to do: eyeball in Expo Go
- [ ] T14 Final APK + cron ping
- [ ] FREEZE Mon 2 PM
- [ ] T15 Demo video (Mon 2-8 PM)
- [ ] Checkpoint D: post APK + video in Telegram Submission thread

## Home redesign + effects (details in tasks/plan-home.md)
- [x] H1 Home structure + honest states (skeleton, retry, no fake zeros, streak first)
- [~] H2 Sound system (code done and bundles; needs a listen on a phone; web Switch thumb color is H4)
- [x] H3 Motion effects (flame, count-up, confetti, orb) gated by reduced motion
- [x] H4 Me states + switch thumb + reminders label
- [x] H5 Verify: tsc, 36 server tests, Android export pass; design-is rerun and device pass still to do

## Mood orb + cheer messages (done 2026-11-06)
- [x] Sol takes `mood` (colour + face) and `tint` (colour only); splash cycles colours; check-in success uses the chosen mood
- [x] `cheer_messages` table (bucket + emotion tags + RLS) with 21 preset lines; GET /cheers?mood=&emotions= ranks by tag; Gemini writes tagged lines once a day after 7+ check-ins (consent + crisis gated)
- [ ] **Before the cloud build: re-run supabase/schema.sql in the Supabase SQL editor** (adds cheer_messages and the preset rows; it is idempotent)
- [ ] Device check: orb colours/faces on a phone; splash colour cycle

## Calm toolkit (details in tasks/plan-calm.md) - after step 4 polish, before the freeze if time allows
- [x] C1 Calm hub (4 cards) + Home tile; sounds moved to /sounds
- [x] C2 Nature sounds (built earlier)
- [x] C3 Meditation timer (built earlier)
- [x] C4 Stopwatch
- [~] C5 Memory pairs done; glow sequence skipped
- [ ] C6 Verify

## Private friend (details in tasks/plan-vault.md) - BUILD FIRST (user decision)
- [x] V1 Crypto + vault core (tests first)
- [x] V2 Private space screen
- [x] V3 Daily "how was your day" friend chat (local)
- [x] V4 Opt-in "Ask Sol about this" (warned)
- [x] V5 Evening reminder
- [ ] V6 Privacy verification (browser run for /friend passed; real-phone SecureStore + optional app lock still open)
- Note: V2 checked in a browser via a dev-only insecure stand-in (private.tsx shows a red warning there); still needs a real-phone check of SecureStore. Privacy e2e (no network carries the note, storage is ciphertext, survives reload) passed in the browser run.

## Strategy
- [x] COMPETITORS.md: competitor profiles, feature matrix, our edge, gaps, roadmap (competitor prices and some matrix cells unverified; re-check before pitching)

## Roadmap (details in tasks/plan-roadmap.md)
Bucket A, before the freeze (Mon 9 Nov 2 PM):
- [x] R1 Private friend chat (= V3-V5 above)
- [x] R2 Mood-matched affirmations ("Another one", "Keep this" into the vault)
- [x] R3 Calm hub + nature sounds (= C1-C2)
- [x] R4 Meditation timer (= C3; cut first)
- [~] R5 Icons + splash multicolour DONE (scripts/gen-icons.mjs); H4 Me polish DONE. STILL YOURS: re-run supabase/schema.sql in the cloud SQL editor; fill the REPLACE-ME values in mobile/eas.json (API URL, Supabase URL, anon key); real-phone pass; APK build (you log in to EAS)
Bucket B, after the hackathon:
- [ ] R6 Hindi  - [ ] R7 On-device mood insights  - [ ] R8 Weekly opt-in AI reflection  - [ ] R9 App lock  - [ ] R10 Data export

## AI experience gaps (done 2026-11-07)
- [x] A1 Sol remembers earlier chats (consent-gated), wellbeing score + tone preference in prompt
- [x] A2 Tools + cards: daily challenge (+15 XP), 3-step plan, wellbeing check invite
- [x] A3 WHO-5 wellbeing screen (/wellbeing) + "How Sol talks" on Me
- [ ] **Re-run supabase/schema.sql** (adds challenge type, profiles.style, profiles.wellbeing)
- [x] A4 Sol remembers label, Gentle/Direct tones, persisted plan/challenge state, Home wellbeing prompt (14-day, snoozable), Clear what Sol remembers, challenge count on Home
- [x] A5 Achievements: 6 badges (best-streak based) in /stats, horizontal row on Journey

## Home declutter (tasks/plan-home.md, 2026-11-07)
- [x] H-P1 Trim Home (XP/level/challenges removed, affirmation moved to Calm)
- [x] H-P2 Flame and count-up animate once
- [x] H-P3 Me already shows Loading... (no skeleton needed); browser default focus ring present on web, no change

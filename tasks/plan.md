# Plan: Solace AI mobile app (hackathon build), rev 2

## Context
Build the Solace AI hackathon entry described in `HACKATHON_SUMMARY.md`: a calm, AI-powered mental-wellness companion, built as a React Native + Expo app on a Node backend with a database. Judges shortlist mainly on the **demo video** and **UI/UX**. The AI and notifications must actually work, including when a judge installs the APK cold.

- **Deadline: Tue 10 Nov 2026, 11:59 AM.** Today is Fri 6 Nov, which leaves about 3.5 days. **Feature freeze is Mon 2 PM.** From Mon 2–8 PM the only work is the demo video.
- User decisions: **Gemini free tier** for the AI, and **Node Express + Supabase** (Postgres + auth).
- Environment: Node 24 and git are installed. There is no Java or Android SDK, so the **APK is built in the cloud with EAS** (free tier, 20–90 min queue). The first build goes out on Friday night.
- Rev 2 folds in the review feedback: early APK, warming the server, an explicit streaming fix, local JWT verification, `local_date`, guest/demo login, seeded demo data, a test-nudge button, two-layer safety, and an updated cut line.

On approval, the first execution step writes this plan to `tasks/plan.md` and the checklist to `tasks/todo.md`. Neither file exists yet.

---

## 1. Reuse: free open-source starting points
| Use | Repo (license) | What we take |
|---|---|---|
| **App base** | `expo/examples/with-router-ai` (MIT, official, SDK 57) via `npx create-expo-app -e with-router-ai` | Expo Router, NativeWind, Reanimated 4, AI SDK `useChat`, `components/chat.tsx`, `tool-cards.tsx`, keyboard handling, `expo/fetch` streaming |
| Auth pattern | `Guidondor/expo-supabase-starter` (MIT) | Supabase session storage (AsyncStorage) + auth-gate layout pattern |
| Feature reference | `mdkaifansari04/nirvana-ai` (MIT, Next.js) | Feature and prompt ideas only. It is web-only, so we don't fork it |
| Notifications | Expo docs `expo-notifications` | Local scheduled reminders + tap-to-deep-link |

## 2. Competitor teardown: what to borrow (patterns only, no branding)
| App | Pattern | Solace version |
|---|---|---|
| **Wysa** | Mascot-guided CBT chat with quick-reply chips | **"Sol"**: an animated soft-glow mascot, plus chips under each reply |
| **Finch** | A pet that grows through daily self-care | Sol's glow, **self-love level/XP** and streak all grow |
| **How We Feel** | Mood first, then name the emotion | Check-in in 2 steps: 5 mood faces, then emotion chips, then an optional note |
| **Daylio** | One-tap logging, streak strip | A 1-tap check-in on Home, and a 7-day row of mood-face pills in Journey |
| **Headspace / Calm** | Calm palette, a daily card, a breathing orb | A daily affirmation card, and a breathing orb (4 cycles with haptics) |
| **Ebb / Woebot** | Remembers past moods; safety escalation | Mood-aware context (with consent), plus a two-layer crisis card (Tele-MANAS 14416) |
| **Stoic / Rootd** | Morning/evening reflection prompts | Sol suggests a reflection based on the time of day |

## 3. UX design contract (frontend-ui-engineering)
- **Feel:** calm, loving, uncluttered, with one primary action per screen. Avoid purple gradients and generic card grids.
- **Tokens** (`mobile/src/theme/tokens.ts` + tailwind config):
  - **Light only.** Cream bg `#FBF7F2`, sage primary `#7FA38B`, peach accent `#F2B8A0`, ink `#2E3A35`, muted `#8A958F`.
  - Spacing on a 4-pt scale. Radius 12 for cards, 24 for sheets, full for pills.
  - Fonts: **Fraunces** for headings and **Inter** for body, via `@expo-google-fonts`.
- **Motion and feel:** Reanimated fades and springs of 200–400 ms. `expo-haptics` gives a light tap on select and a success buzz on completion. Respect reduce-motion.
- **States:** every data screen has skeleton, empty (Sol + CTA) and error (retry) states. Slow-server states say "Sol is waking up…", never a frozen spinner.
- **A11y:** touch targets of at least 44 pt, `accessibilityLabel` on icon buttons, contrast of at least 4.5:1, and mood always shown as face + label, never colour alone.
- **Navigation:** 4 tabs: **Home · Sol · Journey · Me**. Check-in and Breathe open as full-screen modals.

## 4. Architecture
```
solace-ai/
  mobile/  (from with-router-ai)
    src/app/(onboarding)/ splash, intro, questions
    src/app/(auth)/       sign-in (email | Continue as Guest | Demo account)
    src/app/(tabs)/       home, sol, journey, me
    src/app/checkin.tsx, breathe.tsx, chat/[id].tsx, reminders.tsx
    src/components/       Sol (react-native-svg + reanimated), MoodPicker, BreathOrb, MoodWeekRow
    src/lib/api.ts        fetch wrapper (adds JWT, sends tz-local dates)
    src/lib/supabase.ts   auth client
    src/lib/notifications.ts
    eas.json              preview profile → APK
  server/  Node + Express on Render
    src/index.js   /health /profile /checkins /activities /stats /conversations /chat /reminders /seed-demo
    src/auth.js    local JWT verify (jose)
    src/ai.js      Gemini via @ai-sdk/google streamText + tools; persona + context builder
    src/safety.js  high-precision self-harm regex
    test/*.test.js node:test
  supabase/schema.sql   tables + RLS + constraints
```
**Key technical decisions (from review)**
- **Auth (TECH-04):** verify the Supabase JWT locally with `jose`. Use `createRemoteJWKSet(SUPABASE_URL/auth/v1/.well-known/jwks.json)`, cached, for projects on asymmetric signing keys. Fall back to HS256 with `SUPABASE_JWT_SECRET` for legacy projects. Then `user_id = sub`. Each request creates a Supabase client with the user's `Authorization` header, so **RLS still enforces row security**.
- **Streaming (TECH-03):**
  - `useChat` uses `DefaultChatTransport({ api: API_URL + '/chat', fetch: expoFetch, headers })`, with `expoFetch` from `expo/fetch`.
  - Express `/chat` has no compression and sets `X-Accel-Buffering: no` and `Cache-Control: no-cache`. It returns `streamText(...).pipeUIMessageStreamToResponse(res)`.
  - **Timebox: 60 min.** If it isn't working by then, switch to a JSON reply with a client-side typewriter effect.
- **Dates (DATA-01):**
  - `mood_checkins.local_date` and `activities.local_date` are `DATE NOT NULL`, sent by the client in the device timezone.
  - `UNIQUE(user_id, local_date)` on check-ins, written with `ON CONFLICT … DO UPDATE`.
  - Streak and XP are computed from `local_date` only. Never use `CURRENT_DATE`.
- **Memory (DATA-03):** the `memory_summary` refresh runs fire-and-forget via `setImmediate` after the stream closes. It sits in `try/catch` and skips on 429.
- **Safety (UX-03), in two layers:**
  1. A high-precision regex in `safety.js` catches explicit self-harm phrases. It returns the crisis card **without calling the LLM**, and is tested against false positives like "dying of embarrassment".
  2. A Gemini `showCrisisResources` tool handles nuanced distress.
- **Warm-up (TECH-02):** the splash screen mounts and fires an unauthenticated `GET /health`. From Monday night until judging ends, a cron-job.org ping hits it every 10 min.
- **Data model** (RLS by `user_id`):

  | Table | Key columns |
  |---|---|
  | `profiles` | name, goals[], answers jsonb, memory_consent, memory_summary, is_demo |
  | `mood_checkins` | mood 1–5, emotions[], note, local_date |
  | `activities` | type, xp, local_date |
  | `conversations` | |
  | `messages` | role, parts jsonb |
  | `reminder_prefs` | |
- **AI tools:** `suggestBreathing`, `suggestAffirmation`, `suggestReflection` and `showCrisisResources`. They render through the reused `tool-cards.tsx` as tappable cards that deep-link into features.
- **Notifications:** local `expo-notifications` schedules come from the reminder prefs. They fire with the app closed. `data.url` (e.g. `solace://checkin`) is handled by a router listener. A **"Send test nudge (5 s)"** button covers the demo and the judges (UX-02). Server push is skipped; add it if inactivity nudges are wanted.

## 5. Dependency graph
```
schema.sql ─ auth.js (jose) ─┬─ /profile ── onboarding + auth (guest/demo) ── /seed-demo
                             ├─ /chat + /conversations ── Sol chat ── history ── tool cards + safety
                             ├─ /checkins (local_date) ── Check-in ─┐
                             └─ /activities ── Breathe ─────────────┴─ /stats ── Home
tokens + Sol mascot ── every screen
eas.json + scheme `solace://` ── first APK (Fri) ── notifications + deep links
```

## 6. Tasks (vertical slices, in execution order)

### Phase 0: Foundation (Fri)

**T1. Scaffold + design system** (M)
- Work: `create-expo-app -e with-router-ai`, delete `api/chat+api.ts`, add the `scheme: "solace"`, tokens/fonts, the 4-tab shell, and the idle animation for the Sol mascot.
- Acceptance: runs on the phone, tabs navigate, fonts and palette show, Sol "breathes".
- Verify: `npx tsc --noEmit`, `npx expo lint`, check on the device.

**T2. Server + schema, deployed** (M)
- Work: Express, apply `schema.sql` (with `local_date` + the unique constraint), `auth.js` (jose), `/health`, deploy to Render. In Supabase: **disable Confirm Email** and **enable Anonymous sign-ins**.
- Acceptance: public `/health` returns 200; no token returns 401; a valid token resolves the user locally.
- Verify: `node --test` (auth) + curl the deployed URL.

**T2.5. First EAS preview APK** (S, CRITICAL)
- Work: `eas.json` preview profile, then `eas build -p android --profile preview`. Add `expo-notifications` and a stub "test nudge" before the build.
- Acceptance: the APK installs; `adb`-free check that `solace://checkin` opens the app from the browser; the 5 s test notification arrives with the app backgrounded.
- Verify: on a real phone, Saturday morning at the latest.

**Checkpoint A:** the APK talks to the deployed `/health`, deep links and the test notification work, and the RLS policies are reviewed.

### Phase 1: First run + AI core (Sat)

**T3. Splash + onboarding** (M)
- Work: animated Sol splash with the mission line, which also **fires the `/health` warm-up**; 3 intro slides; 3 questions (reason for coming, recent mood, preferred check-in time). Answers are held in local state and AsyncStorage until auth.
- Acceptance: shown only on first launch, skippable, answers survive until sign-up.
- Verify: fresh install shows the flow; relaunch skips it.

**T4. Auth: email, Guest and Demo → profile** (M)
- Work:
  - Email/password sign-up.
  - **"Continue as Guest"** via `signInAnonymously()`.
  - **"Try demo account"**: signs in `demo@solace.ai` and calls `/seed-demo`. Seeding is idempotent and creates 6 past days of moods, 2 past conversations and a 5-day streak.
  - Onboarding answers go to `PUT /profile`, and the auth gate lives in the root layout.
- Acceptance: all 3 paths reach Home within 2 taps; the session persists; the demo account shows populated Journey and history.
- Verify: manual run + check the rows in Supabase.

**T8. Sol AI chat** (M, HIGH RISK, so it comes first)
- Work: streaming `/chat` (per TECH-03, 60-min timebox), persona prompt, injected profile + last 7 check-ins (when consent is on), messages persisted, async memory summary.
- Acceptance: replies stream (or typewriter if we fell back); Sol references the latest check-in; chats survive a restart.
- Verify: server test with a mocked model + manual chat on the APK.

**Checkpoint B:** splash → onboarding → Guest/Demo → Home → chat with Sol works on the phone.

### Phase 2: Daily loop (Sat night – Sun)

**T5. Mood check-in** (M)
- Work: modal with faces → chips → note, then `POST /checkins` with `local_date` as an upsert; haptic + "You showed up today".
- Acceptance: saved; a second check-in the same day updates instead of duplicating; Home reflects it.
- Verify: `node:test` for the upsert + day-boundary case (IST 00:30).

**T7. Breathe** (S)
- Work: BreathOrb runs 4-4-4 for 4 cycles with a haptic per phase, a reduce-motion fallback, and a completion screen that sends `POST /activities` for +XP.
- Acceptance: completes 4 cycles; XP increases.
- Verify: manual run.

**T6. Home dashboard** (M)
- Work: time and name greeting; Sol with level/XP/streak (`GET /stats`); daily affirmation; "Sol suggests" card; quick actions.
- Acceptance: stats are correct after a check-in and a breathe session; skeleton, empty, error and "waking up" states all show.
- Verify: `node:test` for the streak/XP calc + manual run.

**T9. Chat history** (S)
- Work: list in Sol/Journey; open and continue; New chat; swipe-to-delete with confirm.
- Acceptance: view, continue, start and delete all persist.
- Verify: manual run + DB rows.

**T10. Tool cards + two-layer safety** (S)
- Work: breathing, affirmation, reflection and crisis cards with deep links; quick-reply chips; `safety.js` regex short-circuit plus the `showCrisisResources` tool.
- Acceptance: "I'm so anxious" gives a breathing card that opens Breathe; explicit self-harm text always gives the crisis card with no LLM call; "dying of embarrassment" does **not** trigger it.
- Verify: `node --test` for `safety.js` + manual run.

**Checkpoint C:** on the APK, the full loop works: check-in → Sol suggests breathing → breathe → XP/streak on Home → history persists.

### Phase 3: Retention + polish (Mon, until 2 PM freeze)

**T11. Reminders** (S)
- Work: toggles and times for check-in, affirmation, breathe, self-care and a custom reminder; schedule them; tap to deep-link; prefs go to `/reminders`; a visible **"Send test nudge (5 s)"** button.
- Acceptance: the test nudge arrives with the app backgrounded or closed, and the tap opens the right screen.
- Verify: on the APK.

**T12. Journey + Resources** (S)
- Work: **7-day row of mood-face pills** (flexbox, no chart lib); achievements (first check-in, 3- and 7-day streak); Resources with articles, helplines, and "Find a therapist" (maps search).
- Acceptance: it reflects real or seeded data, and the links open.
- Verify: manual run with the demo account.

**T13. Polish pass** (M)
- Work: transitions, haptics audit, empty/error states, a11y labels, copy tone. **No dark mode.**
- Acceptance: the frontend-ui-engineering checklist passes; no console errors; works on a small Android screen.
- Verify: walk through every screen.

**T14. Final APK** (S)
- Work: rebuild with EAS, install on a clean phone, start the cron-job.org ping.
- Acceptance: a smoke test passes on a fresh install with the server cold.
- Verify: wait 20 min, open the APK, and check the "waking up" state recovers.

**Freeze: Mon 2 PM.** No features after this.

**T15. Demo video, Mon 2–8 PM** (protected)
- Script, 3–4 min:
  1. Hook and the problem.
  2. Splash and onboarding.
  3. Demo login, showing the streak going from 5 to 6.
  4. Check-in.
  5. The AI "magic moment": Sol remembers the mood and suggests breathing, then breathe.
  6. History.
  7. Test nudge, then the tap deep-links.
  8. A tech slide.
- Acceptance: the video is edited and uploaded.
- Verify: watch it end to end once.

**Checkpoint D (Mon night):** the APK link and video are posted in the Telegram Submission thread, well ahead of Tue 11:59 AM.

**Cut line, in order:**
1. Dark mode (already cut).
2. Google login.
3. Achievements.
4. Reflection tool card.

**Never cut:** AI chat + history, check-in, breathing, reminders + test nudge, demo account, the video.

## 7. Risks
| Risk | Impact | Mitigation |
|---|---|---|
| RN streaming from Express fails | High | `expoFetch` + no buffering; 60-min timebox, then JSON + typewriter |
| Render cold start (30–60 s) | High | Splash warm-up ping, "Sol is waking up" UI, cron ping from Mon night |
| EAS queue / native config bugs | High | First APK on Fri night (T2.5) |
| Gemini free-tier 429 | Med | Short context, async summary, one retry, "Sol is resting" state |
| Timezone streak bugs | Med | Client `local_date` + unique constraint + tests |
| Judge friction at the auth wall | High | Guest + Demo buttons |
| Over-scoping | High | Mon 2 PM freeze + cut line |

## 8. Accounts the user must create (free)
Supabase (URL, anon key, service key; JWT secret if legacy), Google AI Studio key, Render, Expo/EAS, cron-job.org. Keys go in `.env` and are **never committed** (`.gitignore`).

## Verification (end-to-end)
- `cd server && node --test`: auth 401 and local verify, check-in upsert + IST day boundary, streak/XP, safety true and false positives.
- `cd mobile && npx tsc --noEmit && npx expo lint`.
- On the EAS APK on a real Android phone with the server cold:
  1. Install, then splash ("waking up" recovers), then onboarding.
  2. **Try demo account** shows a 5-day streak.
  3. Check-in makes it 6.
  4. Chat: Sol mentions the mood and offers a breathing card, then 4 cycles, then XP goes up.
  5. Reopen the chat from history, then delete one.
  6. Test nudge (5 s), background the app, then the tap lands on the check-in.

## T13a: Reanimated `className` dropped (found 2026-11-06)
Symptom: Home looked unstyled (no cards, invisible Check in button). Root cause: NativeWind v4 only styles registered components, and Reanimated's `Animated.View`/`Animated.Text` were not, so every `className` on them was silently dropped (PressScale, Button, Chip, Dot, Skeleton, Home/Journey cards, Breathe orb, splash title). Fix: `cssInterop(Animated.View|Text, { className: "style" })` once in `components/ui.tsx`. Verified by a 390x844 CDP screenshot (`scrollWidth == innerWidth`). Note: headless Chrome on Windows enforces a ~500 px minimum window, which fakes overflow; emulate device metrics instead.

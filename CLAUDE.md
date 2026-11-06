# Solace AI: project guide for Claude

Hackathon entry (deadline **Tue 10 Nov 2026, 11:59 AM**): a calm AI wellness companion. Judges weigh the **demo video** and **UI/UX** most. Full requirements: `HACKATHON_SUMMARY.md`. Plan and task order: `tasks/plan.md`, progress: `tasks/todo.md` (tick tasks off as they finish).

## Layout
- `mobile/`: Expo SDK 57 + Expo Router + NativeWind + Reanimated. Base is `expo/examples/with-router-ai`.
- `server/`: Node 24 ESM + Express. Supabase (Postgres + auth), Gemini via the Vercel AI SDK.
- `supabase/schema.sql`: tables + RLS. Run once in the Supabase SQL editor.
- `docker-compose.yml`: local API with hot reload. `server/Dockerfile` is also what Render deploys.

## Commands
- Server tests: `cd server && node --test` (must stay green).
- Local backend: `node scripts/gen-keys.mjs` once, then `docker compose up -d --build` (project `solace`: db, auth, rest, gateway :8000, schema job, api :4000). Real Postgres + RLS, so use it to test API changes end to end. `docker compose down -v` resets data.
- Server only (cloud Supabase): `cd server && npm run dev`.
- Mobile: `cd mobile && npx expo start` (Expo Go on Android and iPhone).
- Mobile checks: `npx tsc --noEmit`, and `CI=1 npx expo export -p android --output-dir $TEMP/x` to prove it bundles.
- APK: `cd mobile && npx eas-cli build -p android --profile preview` (the user logs in to EAS themselves).

## Rules that matter
- **Never commit secrets.** `.env` files are gitignored. Only `*.env.example` and public values go in git. EAS cloud builds don't see `.env`, so public `EXPO_PUBLIC_*` values live in `mobile/eas.json` (`build.preview.env`).
- **The app and server must boot with no keys.** `isSupabaseConfigured()` guards `createClient` on both sides. `/health` reports `configured`, and DB or AI routes return 503 `not_configured`.
- **Dates are device-local.** The client sends `local_date` (`YYYY-MM-DD`). Never use `CURRENT_DATE` or UTC for streaks. Streak/XP logic lives in `server/src/stats.js`.
- **Auth is verified locally** with `jose` (`server/src/auth.js`). Data access uses a request-scoped Supabase client with the user's JWT, so RLS enforces row security.
- **Safety:** `server/src/safety.js` short-circuits explicit self-harm phrases with the crisis reply (Tele-MANAS 14416). When it fires on `/chat`, return a valid AI SDK UI message stream, not plain JSON.
- **Demo sandbox:** "Try the demo" uses a fresh anonymous user plus `POST /seed-demo` (5-day streak, so checking in makes it 6). Seeding is skipped if the user already has data.
- **Notifications:** call `ensureNotificationsReady()` (channel + permission) before scheduling anything. Test on the APK, not only Expo Go.

## UI rules (frontend-ui-engineering)
- Light theme only. Tokens are in `mobile/tailwind.config.js` and `mobile/src/theme/tokens.ts`. Fraunces for headings (`font-heading`), Inter for body.
- Calm and uncluttered: one primary action per screen, no purple gradients, no generic card grids.
- Touch targets of at least 44 pt, `accessibilityLabel` on icon buttons, mood always shown as face plus label.
- Every data screen has loading, empty and error states. Slow server shows "Sol is waking up", never a frozen spinner.
- Reuse `components/ui.tsx` (`Button`, `Chip`, `Dots`, `tap`, `success`) and `components/sol.tsx` before writing new primitives.

## Working style
- Vertical slices, one commit per task: `git -c safe.directory=* -c user.name=... commit`. Don't change global git config.
- Server logic is test-first (`server/test/*.test.js`). Run tests and `tsc` before saying a task is done.
- Cut line if time runs short: Google login, achievements, reflection tool card. Never cut AI chat and history, check-in, breathing, reminders, the demo account, or the video.
- Feature freeze Mon 2 PM. Mon 2–8 PM is for the demo video only.

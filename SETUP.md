# Setup

Never commit real keys: `.env` files are gitignored.

## Option A: everything local in Docker (fastest, no accounts)
One Compose project named **solace** runs Supabase (Postgres + auth + REST behind a gateway) and the API:

| Container | Role | Port |
|---|---|---|
| `solace-db` | Postgres (Supabase image) | 54322 |
| `solace-auth` | GoTrue (email + anonymous sign-in, no email confirmation) | via gateway |
| `solace-rest` | PostgREST | via gateway |
| `solace-gateway` | nginx, the single "Supabase URL" | 8000 |
| `solace-schema` | one-shot: applies `supabase/schema.sql` | n/a |
| `solace-api` | our Express API (hot reload from `server/src`) | 4000 |

```bash
node scripts/gen-keys.mjs        # creates ./.env with generated secrets, prints the mobile/.env values
# add GEMINI_API_KEY to ./.env
docker compose up -d --build
curl localhost:4000/health       # {"ok":true,"configured":{"supabase":true,...}}
```
Paste the printed `EXPO_PUBLIC_*` lines into `mobile/.env` (the phone must be on the same Wi-Fi; allow ports 4000 and 8000 in Windows Firewall).
Reset everything: `docker compose down -v`. Data lives in the `solace_solace_db` volume. Inspect data with `psql postgres://postgres:<POSTGRES_PASSWORD>@localhost:54322/postgres`.

Local Docker is for development. For the APK you submit, use Option B so judges' phones can reach it.

## Option B: cloud (needed for the APK)

## 1. Supabase (database + auth)
1. Create a project at supabase.com.
2. **SQL Editor** → paste and run `supabase/schema.sql`.
3. **Authentication → Providers → Email**: turn **off** "Confirm email".
4. **Authentication → Sign In / Providers**: turn **on** "Allow anonymous sign-ins".
5. **Project Settings → API**: copy the Project URL, the `anon` key and the `service_role` key.
   - Legacy HS256 projects only: also copy the **JWT Secret**. Projects using the newer signing keys don't need it.

## 2. Gemini
Create a free key at aistudio.google.com → "Get API key".

## 3. Env files
`server/.env`
```
PORT=4000
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...      # server only, never put this in the app
SUPABASE_JWT_SECRET=               # legacy projects only
GEMINI_API_KEY=...
```
`mobile/.env`
```
EXPO_PUBLIC_API_URL=https://<your-service>.onrender.com
EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=...
```
Check `GET /health`: it should report `"supabase": true, "gemini": true`.

## 4. Run locally
- API: `docker compose up` (hot reload, port 4000) or `cd server && npm run dev`.
- App: `cd mobile && npx expo start`, then scan the QR with Expo Go (Android or iPhone).
- A phone can't reach `localhost`. Use the deployed Render URL as `EXPO_PUBLIC_API_URL`, or your PC's LAN IP (`http://192.168.x.x:4000`) and allow port 4000 in Windows Firewall.

## 5. Deploy the API to Render
1. New → **Web Service** → connect the repo (or a zip upload), **Root Directory** `server`, **Runtime** Docker.
2. Add the same env vars as `server/.env` (except `PORT`).
3. Health check path: `/health`.
4. Free tier sleeps after about 15 minutes. The app pings `/health` on launch, and a free cron-job.org job hitting `/health` every 10 minutes keeps it warm from Monday night until judging ends.

## 6. Build the APK (EAS)
1. In `mobile/eas.json`, replace the three `REPLACE-ME` values under `build.preview.env` (the Render URL, Supabase URL, anon key). EAS cloud builds don't read your `.env`.
2. ```bash
   cd mobile
   npx eas-cli login
   npx eas-cli build -p android --profile preview
   ```
3. Download the APK from the build link, install it on an Android phone.
4. Check on the APK: the `solace://checkin` deep link, and the "Send test nudge (5 s)" notification arriving with the app closed.

iOS: Expo Go works for development. A TestFlight build needs a paid Apple Developer account and is only requested at the final stage.

## Troubleshooting
| Symptom | Fix |
|---|---|
| App says "Setup needed" | `mobile/.env` empty or still has `REPLACE-ME`. Restart `expo start -c` after editing. |
| 401 from the API | Token expired or `SUPABASE_URL` mismatch between app and server. |
| First request hangs 30–60 s | Render free tier cold start. Wait, or set up the cron ping. |
| Chat doesn't stream | See the fallback in `tasks/plan.md` (non-streamed reply + typewriter). |
| No notification on Android 13+ | Allow notifications for the app in system settings. |

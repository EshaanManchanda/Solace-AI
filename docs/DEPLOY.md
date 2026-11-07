# Deploy Solace: Supabase (cloud) + Render

Order matters: **Supabase first, then Render, then the app**. Budget about 45 minutes.
Never paste real keys into git. Keys go only into the Supabase/Render dashboards and `mobile/eas.json` (public values only).

You will collect these values. Keep a scratch note open:

| Name | Where it comes from | Goes into |
|---|---|---|
| `SUPABASE_URL` | Supabase > Project Settings > API | Render, `eas.json` |
| `SUPABASE_ANON_KEY` | same page (public) | Render, `eas.json` |
| `SUPABASE_SERVICE_ROLE_KEY` | same page (**secret**) | Render **only** |
| `SUPABASE_JWT_SECRET` | same page, legacy projects only | Render (if shown) |
| `GEMINI_API_KEY` | aistudio.google.com | Render **only** |
| `CONTACT_EMAIL` | an address you are happy to show publicly | Render |
| Render URL | Render, after the first deploy | `eas.json` |

---

## Part 1: Supabase (database + sign-in)

1. Go to supabase.com > **New project**. Pick a name, a strong database password (save it), and the region closest to your users. Wait for it to finish creating.
2. **Create the tables.** Open **SQL Editor > New query**, paste the whole of `supabase/schema.sql`, click **Run**. It is safe to run again later. You should see "Success. No rows returned".
   - Check: **Table Editor** lists `profiles`, `mood_checkins`, `activities`, `conversations`, `messages`, `reminder_prefs`, `cheer_messages`.
3. **Sign-in settings** (Authentication):
   - **Sign In / Providers > Allow anonymous sign-ins: ON** (the "Try the demo" guest account needs this).
   - **Providers > Email**: enabled. **Confirm email: OFF** for now (see the note at the end).
4. **Password-reset link.** Authentication > **URL Configuration**:
   - **Site URL**: your Render URL (fill it in after Part 2; any https URL works until then).
   - **Redirect URLs**: add `solace://**` (the installed app) and `exp://**` (Expo Go while testing).
   - Without these, the "forgot password" email link will not open the app.
5. **Copy the API values.** **Project Settings > API** (or **API Keys**):
   - Project URL, the `anon` key, the `service_role` key.
   - Use the **Legacy API keys** tab (`anon` / `service_role`) if you see both tabs: those are what this server was tested with. The newer `sb_publishable_` / `sb_secret_` keys should also work, but have not been tested with this server.
   - If a **JWT Secret** is shown (legacy projects), copy it too. Newer projects use signing keys that the server verifies automatically.
6. (Recommended) Authentication > **Rate Limits / Attack Protection**: keep the defaults for anonymous sign-ins, and turn on CAPTCHA if you expect real public traffic.

> **Free-plan warning:** free Supabase projects **pause after about a week of inactivity**. A paused project makes the whole app fail. For public use, upgrade the project (paid plan), or at least open it before the demo.

---

## Part 2: Render (the API)

### 2a. Put the code on GitHub
Render deploys from a Git repo. Push this repo to GitHub (private is fine). `.env` files are gitignored; check `git status` shows no secrets before you push.

### 2b. Create the service
1. render.com > **New > Web Service** > connect GitHub > select the repo.
2. Settings:
   - **Name**: `solace-api` (this becomes `https://solace-api.onrender.com`).
   - **Region**: same area as your Supabase region.
   - **Language / Runtime**: **Docker**.
   - **Root Directory**: `server`
   - **Dockerfile Path**: `./Dockerfile`
   - **Instance type**: **Free** is fine for testing but it **sleeps after ~15 minutes idle** (the first request then takes up to a minute; the app shows "Sol is waking up"). For public use pick a **paid instance** (no sleep).
3. **Advanced > Health Check Path**: `/health`
4. **Environment variables** (Add):

   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `SUPABASE_URL` | from Part 1 |
   | `SUPABASE_ANON_KEY` | from Part 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from Part 1 (secret) |
   | `SUPABASE_JWT_SECRET` | only if Supabase showed one |
   | `GEMINI_API_KEY` | your key |
   | `CONTACT_EMAIL` | public contact address (shown on `/privacy`) |

   Do not set `PORT`: Render provides it and the server reads it.
5. Click **Create Web Service** and wait for the first deploy ("Your service is live").

### 2c. Gemini key
- A free AI Studio key works for testing. **For public use, use a key from a billing-enabled Google Cloud project**: free-tier API data may be used by Google to improve its products, which is not appropriate for people's mood notes and chats. Also set a quota/budget alert.

### 2d. Verify the API
Replace the URL with yours:
```bash
curl https://solace-api.onrender.com/health
# {"ok":true,"configured":{"supabase":true,"gemini":true}}
```
- `supabase:false` or `gemini:false` means a missing/misspelled env var. Fix it in Render > **Environment**; it redeploys automatically.
- Open `https://solace-api.onrender.com/privacy` in a browser. It must show your contact email, not "contact address is not set".
- Go back to Supabase > URL Configuration and set **Site URL** to this Render URL.

---

## Part 3: Point the app at it

1. Edit `mobile/eas.json`. In **both** `build.preview.env` and `build.production.env` replace:
   ```
   "EXPO_PUBLIC_API_URL": "https://solace-api.onrender.com",
   "EXPO_PUBLIC_SUPABASE_URL": "https://<your-project>.supabase.co",
   "EXPO_PUBLIC_SUPABASE_ANON_KEY": "<anon key>"
   ```
   Only public values go here. **Never** put the service-role key or Gemini key in the app.
2. For Expo Go / local testing against the cloud, put the same three lines in `mobile/.env`.
3. Build:
   ```bash
   cd mobile
   npx eas-cli login
   npx eas-cli init                      # first time only
   npx eas-cli build -p android --profile preview      # installable APK (OnePlus etc.)
   npx eas-cli build -p ios --profile production       # then submit to TestFlight
   ```
   Store release steps: `docs/PUBLIC-RELEASE.md`.

---

## Part 4: End-to-end test on the deployed stack
On a phone with the new build (or Expo Go with the cloud `.env`):
1. **Try the demo**: should open a space with a 5-day streak.
2. Check in: streak becomes 6.
3. Chat with Sol: a reply streams in (first call after idle may take a minute on the free Render tier).
4. Type a crisis phrase: you must get the Tele-MANAS (14416) card.
5. Reminders: allow notifications and tap the test nudge.
6. Me > **Delete my account** (on a throwaway guest): then in Supabase > Authentication > Users the guest is gone.
7. Supabase **Table Editor**: data from your test appears in `mood_checkins`, `messages`.

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| App says it can't reach the server | Wrong `EXPO_PUBLIC_API_URL`, or Render free instance is waking up (wait ~1 min and retry). |
| `/health` shows `supabase:false` | `SUPABASE_URL`, `SUPABASE_ANON_KEY` or `SUPABASE_SERVICE_ROLE_KEY` missing in Render. |
| Every request returns 401 | Keys from a different Supabase project, or (legacy project) `SUPABASE_JWT_SECRET` missing. |
| "Try the demo" fails | Anonymous sign-ins are off (Part 1, step 3). |
| Everything fails after some days | Free Supabase project paused. Open the dashboard and restore it. |
| Chat says Sol had trouble / resting | Gemini quota or overload. Check the Render logs; the server falls back across models automatically. |
| Password-reset email link does nothing | Redirect URLs missing `solace://**` (Part 1, step 4). |
| `/privacy` says contact address not set | `CONTACT_EMAIL` not set in Render. |
| Build fails on Render | Root Directory must be `server`; check the build log. |

## Rolling back
- **Render**: service > **Events / Deploys** > pick the last good deploy > **Rollback**.
- **Database**: the schema file is additive and idempotent, so there is nothing to undo for a normal release. Take a Supabase backup (paid plans) before any destructive change.

## Notes before real public traffic
- **Email confirmation is OFF** so sign-up is instant. Anyone can register with any email address. Before a large public launch, turn it ON and set up the confirm-email redirect, otherwise accounts can be created for other people's addresses.
- Render's free tier and Supabase's free tier are for demos. Plan for paid tiers for public use.
- The server caps chat at 20 messages/min per user and 60/min overall to protect your Gemini quota. If real traffic outgrows that, raise `GLOBAL_MAX` in `server/src/chat.js` and your Gemini quota together.

# Public release checklist (Android + iPhone)

Code side is done: in-app account deletion, `/privacy` and `/terms` pages, `production` EAS profile, hardened API.
These steps need your accounts, so only you can do them. Do them in this order.

## 1. Backend on real hosting
Step-by-step: **`docs/DEPLOY.md`** (Supabase cloud + Render). The list below is the short version.

- [ ] **Supabase (cloud):** run the current `supabase/schema.sql` in the SQL editor (new `messages` policy + xp/note constraints). Enable **Anonymous sign-ins**. Auth > URL config: set your site URL.
- [ ] **Render:** deploy `server/` (Dockerfile). Env: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET` (if HS256), `GEMINI_API_KEY`, `CONTACT_EMAIL`, `NODE_ENV=production`.
  - Free tier sleeps after idle, so the first request takes ~30 s. Use a paid instance for public use.
- [ ] **Gemini:** put the API key on a **billing-enabled (paid) project**. Free-tier API data may be used by Google to improve its products, which is not acceptable for mood notes and chats. Set a quota alert.
- [ ] Check `https://<your-api>/health` and open `https://<your-api>/privacy` (it must show your contact email, not the "not set" notice).

## 2. Point the app at it
- [ ] In `mobile/eas.json`, replace the three `REPLACE-ME` values under `build.production.env` (API URL, Supabase URL, anon key). The anon key is public by design.
- [ ] `cd mobile && npx eas-cli login && npx eas-cli init` (creates the EAS project id).

## 3. Store accounts and listings
- [ ] **Apple Developer** ($99/yr) and **Google Play Console** ($25 once).
- [ ] Listing text, screenshots (phone sizes), 512x512 icon, feature graphic (Play).
- [ ] **Privacy policy URL:** `https://<your-api>/privacy`. Terms: `/terms`.
- [ ] **Data safety (Play) / App Privacy (Apple):** collects name, email (optional), health-adjacent mood notes and chats; shared with Google (Gemini) and Supabase for app function; no ads, no tracking; user can delete data in-app.
- [ ] **Account deletion:** Play asks for a deletion URL/instructions: "Me tab > Delete my account".
- [ ] Content rating questionnaire. Category: Health & Fitness (Apple) / Health & Fitness (Play). Do not claim therapy or treatment.
- [ ] Apple export compliance: the app uses its own encryption for the Private space. Answer the encryption question in App Store Connect (likely the standard exemption); confirm with Apple's guidance.

## 4. Build and submit
- [ ] Android: `npx eas-cli build -p android --profile production` then `npx eas-cli submit -p android --profile production`.
- [ ] iPhone: `npx eas-cli build -p ios --profile production` then `npx eas-cli submit -p ios --profile production` (goes to TestFlight; submit for review in App Store Connect).
- [ ] Test the **built** apps on a real Android phone and a real iPhone: sign in, check-in, chat, breathing, reminders (notifications), delete account.

## 5. Timing risk (verify current rules in each console)
- Apple review is commonly 1-3 days.
- Google Play personal accounts created recently may be required to run a **closed test with a minimum number of testers for a minimum number of days** before production access. Check Play Console > Dashboard for the exact requirement. If it applies, public Android release cannot happen by Tue 10 Nov; ship the internal/closed track and keep the APK for judges.
- Keep the hackathon APK and Expo Go path as the fallback for the demo. Do not rely on store approval for the submission.

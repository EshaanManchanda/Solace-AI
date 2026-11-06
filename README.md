# Solace AI

A calm, AI-powered wellness companion for your phone. Meet **Sol**, a gentle orb that listens, remembers how you've been, and suggests small things that help: mood check-ins, guided breathing, affirmations and reminders.

Built for the Humanity Founders Solace AI hackathon. See `HACKATHON_SUMMARY.md` for the brief.

## Features
- Splash, onboarding (name, goals, mood, check-in time), email / guest / demo sign-in
- Home with Sol, level, XP and streak
- Daily mood check-in (face, emotions, note)
- Breathing orb (4 cycles, haptics)
- Sol chat: streaming Gemini replies that know your recent moods, suggest activities, and keep history (view, continue, new, delete)
- Crisis safety: explicit self-harm phrases get a Tele-MANAS (14416) card without calling the model
- Gentle reminders that work with the app closed, with a "send test nudge" button

## Stack
| Part | Tech |
|---|---|
| App | React Native, Expo SDK 57, Expo Router, NativeWind, Reanimated |
| API | Node 24, Express, jose (local JWT verify), Zod |
| Data + auth | Supabase (Postgres with RLS, email + anonymous auth) |
| AI | Gemini free tier via the Vercel AI SDK |
| Build / hosting | EAS (APK), Render (Docker) |

## Quick start
See **SETUP.md** for accounts, keys and deploy. In short:
```bash
# local: no accounts needed. cloud: cp server/.env.example server/.env and fill in keys
cp mobile/.env.example mobile/.env     # fill in keys
node scripts/gen-keys.mjs && docker compose up -d --build   # local Supabase + API, project "solace"
cd mobile && npm install && npx expo start   # scan the QR with Expo Go
```
Everything boots without keys. Screens show a "Setup needed" note until `.env` is filled in.

## Tests
```bash
cd server && node --test        # auth, safety, streak/XP, demo seed
cd mobile && npx tsc --noEmit
```

## Project docs
`SETUP.md` setup and deploy · `CLAUDE.md` project guide · `tasks/plan.md` plan · `tasks/todo.md` progress · `docs/DEMO_SCRIPT.md` demo video script · `docs/SUBMISSION.md` submission checklist

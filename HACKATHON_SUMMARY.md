# Solace AI Hackathon: Complete Summary
Sources: Loom briefing video + Notion task page (Humanity Founders)

## TL;DR
- Build a **mobile app prototype** (React Native + Expo) for **Solace AI**, an AI-powered mental-wellness companion.
- Submit a **demo video** (most important) + **APK** (or TestFlight). **No code submission.**
- **Deadline: Tuesday, 10 November 2026, 11:59 AM–12:00 PM**, posted in the Telegram **submission thread**.
- Prize: a **full-time founding-team job offer** at Humanity Founders for the top 1–2%. Others get certificates.

## 1. Hackathon process
- Organizer: Humanity Founders. The hackathon tests your skills and gives you a route to a job.
- Difficulty: "very easy". The organizers say the base app can be built in about a day; your edge comes from **UI/UX and creativity**.
- Watch the full video before asking anything. It answers about 90% of questions.
- **Telegram group**
  - Post submissions **only in the Submission thread**.
  - The **Query section stays closed for about 2 days** at first, so you digest the task before asking.
  - Ask only assignment- or execution-specific questions. Off-topic or undisciplined behaviour can get you **blacklisted** from future Humanity Founders hackathons.
- An off-target submission (for example, not a mobile app) gets **no certificate**.

## 2. Submission
| Item | Details |
|---|---|
| Demo video | **Critical for shortlisting.** The team watches every video but can't install every app. Walk through the whole prototype: features, UI/UX, your thinking. Keep it neat, clean and clear. |
| App build | APK, **or** TestFlight (if you have a Mac, invite team members). Finalists who need it get help (for example, a virtual server); final stage requires a TestFlight upload. |
| Code | **Not required.** Winners keep building as part of the founding team. |
| Where | Telegram group → Submission thread |
| Deadline | **Tue 10 Nov, 11:59 AM / 12 PM** (extended to cover the holiday break) |

## 3. The product: Solace AI
"An AI-powered wellness companion designed to make everyday mental wellness more personal, simple and engaging."
- Goal: a prototype that feels **relaxing, welcoming and genuinely useful**.
- **Objective:** a beautiful, calm, intelligent companion that helps users understand their emotions, care for themselves and build healthier daily habits.
- The reference video is a **starting point, not a spec**. Don't copy it screen by screen; rethink and improve it. (The organizers made the reference in 5–10 min from a prompt, so an exact copy won't stand out.)
- Reference video: https://drive.google.com/file/d/1t427-C13s0plxl4m-a207v2Dy8d2KcpC/view

### Reference prototype contents (from the Loom walkthrough)
- **Self-love level** (Level 1, XP grows over time) + **streak**
- Daily check-in message ("You showed up today")
- **Quick Start:** ZenMosc (talk/companion) · Check-in (mood questions, self-love meter) · Breathe (guided breathing, **4 cycles**) · Resources (stress/anxiety help, "therapist near you" idea)
- It was built for web/tablet; you must make it a **mobile** experience.

## 4. User journey (required)
1. **Splash screen.** A beautiful opening that conveys the mission and feel. Visuals and animation are up to you.
2. **Onboarding.** Short and welcoming: purpose, benefits, the role of the AI companion. Decide what questions to ask.
3. **Sign up / Login.** Create an account, log in, set up a profile. Social login (Google/Apple) is optional; "Get started" style flows are fine.
4. **Home.** The central, personal, calming hub. Ideas: personalized welcome, daily mood check-in, affirmations, AI suggestions, quick access to activities, breathing, progress and streaks, daily recommendations. You don't have to follow the reference layout. *"What would make someone enjoy opening it every day?"*
5. **Main navigation.** Simple and intuitive. You're free to restructure it.

## 5. AI experience (one of the most important parts)
"More than a regular chatbot." The organizers suggest avoiding a plain chat UI and making it conversational and creative (a chat UI is still accepted).
1. **AI companion.** Its own personality; a mascot, character or animated avatar is optional but encouraged. It greets users and reacts to mood.
2. **Natural conversations.** It understands the current mood, responds with empathy, keeps context, personalizes replies and suggests activities. **No generic motivational fluff.**
3. **Personalization over time.** It uses past chats, check-ins, assessments and preferences, **with user consent and control**.
4. **AI-powered activities.** Breathing, reflections, affirmations, self-care, wellness plans and small daily challenges, linked to the rest of the app.
5. **Chat history.** View, continue, start and delete conversations. The AI reuses relevant past context.

## 6. Notifications & reminders (must work)
- Mood check-in, affirmations, breathing, self-care and **custom** reminders
- User-managed preferences and timing
- Work when the app is **backgrounded or closed**
- Tapping a notification **deep-links** to the relevant screen
- Helpful, not distracting

## 7. Existing wellness experiences (rethink freely)
Mood check-ins · wellness assessments · breathing · affirmations · personalized plans · progress tracking · streaks and achievements · resources.
You **don't have to reproduce every feature**. Aim for a **cohesive** experience, and new ideas are welcome.

## 8. Technology
- **Mobile (required):** React Native + Expo
- **Backend:** Node.js (or Python), **functional and API-driven**
- **Database:** PostgreSQL / MySQL / MongoDB / Firebase / Supabase
- You choose libraries, services and AI models. **The AI must be functional, with conversations persisted. Notifications must be functional.**
- AI coding tools (Cursor, Claude, Codex…) are encouraged. **Understand the code AI writes** so you can debug it.

## 9. Design principles
Feel: **calm and loving**, friendly and welcoming, modern and beautiful, personal and emotionally engaging, smooth and easy to navigate.
Pay attention to typography and spacing, colour consistency, animations and transitions, **micro-interactions and haptics**, illustrations, overall feel.
**Not** cluttered, messy or "AI-generated looking". Opening the app should feel relaxing.

## 10. Points to note / judging signals
1. UI/UX: clean, intuitive, smooth. **The biggest differentiator.**
2. Code quality and best practices (for your own learning, since nobody reviews the code)
3. Backend functional and API-driven
4. Core flows work end-to-end
5. **Doing one part extremely well beats doing everything poorly.** Don't overdo it; summarize what you skipped.
6. You're competing against many applicants: what you deliver in the time available matters.

## 11. Prizes & opportunities
- **Winner:** full-time job offer as a founding member (top 1–2%).
- **Prizes:** possibly for the top 3; amounts are at the team's discretion.
- **Internships:** possible for standout submissions.
- **Certificates** (Distinction / Appreciation): functional MVPs liked by the founders, and anyone who stays committed, consistent and respectful to the end.

## 12. Winning checklist
- [ ] Splash → Onboarding → Auth → Home → Nav, fully working
- [ ] AI companion with personality (mascot/avatar), mood-aware, context-keeping, persisted history (view/continue/new/delete)
- [ ] Mood check-in, breathing (4 cycles), affirmations, streak/XP, resources
- [ ] Real push notifications with preferences + deep links
- [ ] Node backend + DB, API-driven
- [ ] Calm, polished UI with animations and haptics
- [ ] **Polished demo video** walking through everything + APK
- [ ] Submitted in Telegram Submission thread before **Tue 10 Nov, 11:59 AM**

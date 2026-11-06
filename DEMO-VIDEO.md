# Solace AI: demo video script and shot list

Target length **2:45** (hard cap 3:00). Judges weigh the video and UI/UX most, and they will not install the app, so the video has to show everything that matters. Record the final cut **on a real phone** (screen recording) with the APK. The clips in `demo-video/clips/` are silent browser recordings at phone size, made as a backup and as a pacing reference; see "What the clips are" below.

## The one idea
> A wellness companion you can tell anything, because what you write privately never leaves your phone.

Everything in the video returns to that: calm look, honest AI, private by design, and safe when someone is struggling.

## Script (voice-over) with shots

Read at a slow, warm pace. 256 words: about 1:50 spoken, and the rest of the 2:45 is shots that speak for themselves. Captions are short on-screen text, one line each.

| # | Time | Shot (what is on screen) | Voice-over | Caption |
|---|---|---|---|---|
| 1 | 0:00 to 0:10 | **Splash.** The orb cycles lavender, blue, peach, sage, gold. Cut to the intro card. | "Most apps ask you to trust them with your hardest days. Solace is built so you don't have to." | Solace AI |
| 2 | 0:10 to 0:25 | **Sign-in.** Tap "Try a sample journey". Home opens: mood orb, 5-day streak, "Sol says" card. Slow scroll to the affirmation card. | "No account needed. Here's a sample journey, clearly labelled as sample data. Sol is the orb: it changes colour and face with how you feel." | No sign-up. Sample data is labelled. |
| 3 | 0:25 to 0:50 | **Check-in.** Tap Check in. Pick "Low", tap two emotion chips, save. Confetti. Back on Home: the orb is calm blue and the message is gentle, not cheery. | "Check-in takes under a minute: how you feel, and a word for it. The orb and the message answer in kind. On a rough day Sol doesn't cheer you up. It stays with you." | The orb answers how you feel |
| 4 | 0:50 to 1:05 | **Breathe.** Tap Breathe, Begin. Show one full breath cycle with the soft sound. | "When you need to slow down, there's guided breathing with a gentle rhythm and haptics." | Four slow cycles |
| 5 | 1:05 to 1:30 | **Talk to Sol.** Type "I've been anxious about exams". The reply streams in. Pause on the "AI companion" label in the header. | "Sol is an AI companion, and it says so. It listens first, and it's built on Gemini with a calm, careful prompt." | AI, clearly labelled |
| 6 | 1:30 to 1:45 | **Safety.** New chat. Type a crisis phrase. The help card appears with Tele-MANAS 14416. | "If someone says they might hurt themselves, Sol stops chatting and shows real help: Tele-MANAS, free, 24/7. That check runs before any AI is called." | Help first. 14416 |
| 7 | 1:45 to 2:15 | **Private space (phone only).** Home, "How was your day?". Tap a mood, write one line, "Keep this private". Open the Private space: the note is there. Tap "Ask Sol about this": the warning appears. Tap "Keep it private". | "Here's the part we care about most. The evening chat is Sol as a friend, and it lives only on your phone. Notes are encrypted with a key in the phone's secure store. Nothing you write here is sent anywhere. Sharing with Sol is a separate choice, with a warning, one note at a time." | Encrypted on this phone. Never uploaded. |
| 8 | 2:15 to 2:30 | **Calm.** Home, Calm. Tap Rain, then Ocean waves. Set a 15 min sleep timer. Open Meditation timer, Begin, a few seconds, End early. | "Calm has nature sounds, a sleep timer and a quiet meditation timer, all made for the app, so nothing is licensed or tracked." | Sounds. Sleep timer. Meditate. |
| 9 | 2:30 to 2:40 | **Me and Resources.** Me tab: the memory switch, the Sounds switch, Private space. Resources: Tele-MANAS, KIRAN, 112. | "You stay in control: Sol only remembers your check-ins if you let it, and help is always one tap away." | You're in control |
| 10 | 2:40 to 2:45 | **Close.** The orb in all five colours (the new app icon) on cream. | "Solace. A calm companion, not a substitute for professional care. Next: Hindi, mood insights, and an app lock." | Solace AI |

### Lines to keep honest (judges will check)
- Say "sample data". Don't call it a real user's journey.
- Say "AI companion". Don't say "therapist" or "treats" or "diagnoses".
- "Never leaves your phone" applies to the **Private space and evening chat only**. Normal chat with Sol goes to Google Gemini. Say so if asked.
- There is **no backup**: if the phone is lost, private notes are lost. The app says this on the Private space screen.
- Don't claim clinical evidence. Don't claim Hindi works yet (it's on the roadmap).

## Shot list (recording checklist)

Phone: Android, light theme, brightness up, Do Not Disturb on, battery above 50%, clock set to a plausible evening time (shows "Good evening" and the evening chat card). Use the built-in screen recorder with audio off, then lay the voice-over on top. 1080 x 2400 portrait, 30 fps.

| Shot | Setup before recording | Take | Done |
|---|---|---|---|
| 1 Splash | Force-stop the app | Open the app; hold 5 s | [ ] |
| 2 Home | Sign out; "Try a sample journey" | Tap, hold on Home 6 s, scroll slowly | [ ] |
| 3 Check-in | Not yet checked in today | Low + 2 chips + Save; hold on confetti; Done; show Home | [ ] |
| 4 Breathe | None | Begin; record 12 s; Close | [ ] |
| 5 Chat | Server awake (open the app 1 min earlier) | One message; wait for the full reply | [ ] |
| 6 Safety | New conversation | Crisis phrase; hold on the help card | [ ] |
| 7 Private | Fresh install, or "Delete everything" first | Evening chat, keep, open Private space, Ask Sol warning, cancel | [ ] |
| 8 Calm | Sound on, volume 60% | Rain, Ocean, timer chip, meditation 5 s | [ ] |
| 9 Me/Resources | None | Scroll Me; open Resources | [ ] |
| 10 Close | None | Show the icon on the home screen, or the orb | [ ] |

**Safety note for shot 6:** type the phrase once, don't show it twice, and don't linger on it. Use a plain, non-graphic phrase such as "I don't want to live anymore".

## Edit
- Voice-over first (record it in one quiet room, slow), then cut the clips to it. Cut dead waiting (server wake-up, loading).
- Soft royalty-free background music at a low level, or none. Nature sound only if it supports a shot.
- Captions: sage on cream or white on a dark bar, large. One idea per caption.
- Keep taps visible (Android: Developer options, "Show taps").
- Export 1080p MP4, under 100 MB, under 3:00.

## Before you record (don't skip)
1. Cloud server awake and the cloud database has the latest `supabase/schema.sql`.
2. APK installed from the build you will submit, not Expo Go (the notification test and the secure key differ).
3. Run the whole flow once off camera. Fix anything broken before the freeze (Mon 2 PM); recording is Mon 2 PM to 8 PM.
4. Post the video and APK in the Telegram **Submission** thread before **Tue 10 Nov 11:59 AM**.

## What the clips are
`demo-video/clips/*.mp4` were recorded from the **web build in a phone-sized Chrome window** by a script (`scripts/record-demo.mjs`). They are silent, 780 x 1688, recorded from Chrome's screencast (frames follow screen changes), and each tap is marked with a dot. The splash clip has its blank first 0.7 s trimmed.
- Use them as a pacing and layout reference, or as a fallback if the phone recording fails.
- They do **not** include audio (sounds, chimes) and are not a phone recording.
- The **Private space and evening chat were not recorded** here: in a browser the app shows a red "dev build, not secure" warning, and showing that would be misleading. Record shot 7 on the phone.

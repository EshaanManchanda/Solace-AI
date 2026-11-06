# Solace AI: demo video script (about 3:30)

Goal: judges see a calm, finished app, and see that Sol is a companion that remembers you, not a chatbot. Lead with the AI, because that is the brief's most important part. The reference video was made in 5-10 min, so ours should be tighter and clearer, not longer.

## Before you record (checklist)
- [ ] Cloud `supabase/schema.sql` re-run (adds challenge type, `style`, `wellbeing`). Without it, challenges and the wellbeing check fail.
- [ ] Record on the **APK on a real phone** (screen-record), not the browser. Notification and vault steps need the phone.
- [ ] Fresh **Try the demo** account (5-day streak, 2 past chats). Do NOT clear memory first.
- [ ] Take the WHO-5 check once before recording so the "Sol is remembering... wellbeing check" label shows. (Score under 50 gives Sol a reason to go gently.)
- [ ] Set tone to **Gentle** for the chat scenes. Gemini output varies, so do 2-3 takes and keep the best.
- [ ] Phone on Do Not Disturb, battery full, brightness up, sounds on for the chimes.
- [ ] If Gemini is slow or out of quota, wait a minute and retake. Never show a frozen spinner or an error in the final cut.

## Script

| Time | On screen | Voiceover (read it calmly, about 140 words per minute) |
|---|---|---|
| 0:00-0:15 | Splash, then intro carousel (swipe once). Sol's orb changing colour. | "Most wellness apps feel like homework. Solace is different: a calm companion called Sol that gets to know you, a little more each day." |
| 0:15-0:35 | Onboarding: name, goal "Less stress", mood, check-in time. Tap **Try the demo**. | "Four quick questions, so Sol knows what you came for. No account needed to try it. This demo has a few days of history already." |
| 0:35-1:00 | Home. Pause on streak (6-day), XP, week of mood faces, Sol's line. | "Home shows your streak, your week, and one line from Sol, matched to how you felt yesterday. One primary action, nothing crowded." |
| 1:00-1:25 | **Check in**: pick mood, two emotions, save. Orb changes colour, confetti, streak goes up. | "A check-in takes under a minute. Sol's colour and face follow your mood, so the app feels alive and personal." |
| 1:25-2:10 | **Talk to Sol**, new conversation. Type: "I'm stressed about work and my head is a mess." Let the **"Sol is remembering earlier chats, recent moods, your wellbeing check"** pill appear. Sol replies softly with one question. Reply once more: "I just feel stuck." | "Here is where Sol is different. It tells you what it's drawing on: your earlier chats, recent moods and your wellbeing check. It doesn't recite them. It listens, reflects, and asks one soft question." |
| 2:10-2:40 | Ask: "Can you give me one tiny thing to do today?" Challenge card appears. Tap **I did it**, see "+15 XP". Go Home: "1 challenge done today". | "When it helps, Sol offers something small and doable, a challenge, a plan or a breathing exercise. Finishing it earns XP and shows up on Home, so the chat connects to the rest of the app." |
| 2:40-3:00 | Back in chat: ask for a plan. Tick one step. Then show a **Breathe** run (4 cycles, soft haptics/chime). | "Plans you can tick off. Guided breathing with gentle haptics. Same companion, different tools." |
| 3:00-3:20 | **Me tab**: tone chips (Gentle / Direct), "Let Sol remember me" switch, **Clear what Sol remembers** row (show it, do not tap). | "You stay in control. Choose how Sol talks. Switch memory off. Or clear everything Sol remembers in one tap. Your check-ins and streak stay." |
| 3:20-3:30 | **Sol tab** history list (open, continue, delete), then Home with the wellbeing prompt or Calm tab sounds, then the Sol orb. | "Every conversation is saved to revisit, continue or delete. Solace: a small daily habit, and a companion that remembers you." |

Closing card (2 s): app name, one-line tagline, "Not a substitute for professional care. In crisis, call Tele-MANAS 14416."

## Things to show quickly if time allows (cut first)
- Private space and "How was your day?" evening chat (stays on the phone, encrypted). Only mention it if the real-phone check passed (`tasks/todo.md` V6 still open).
- Calm tab: nature sounds, meditation timer, memory game.
- Reminders and the 5 s test nudge (notification must be recorded on the APK).
- Journey tab (7-day mood pills) and Resources (helplines).

## Do not show
- The crisis flow in a casual way. If you mention safety, say only: "Sol is built to hand over to Tele-MANAS 14416 if someone may be at risk." Do not type self-harm phrases on camera.
- Error states, spinners, or the browser build.
- The WHO-5 score number. Sol never quotes it.

## Shot and edit notes
- Portrait phone capture, trim dead time while Gemini is thinking (cut from send to first words). Add a 1 s cross-fade instead of a jump cut.
- Keep captions on key screens (streak, "Sol is remembering", +15 XP) for people watching muted.
- One continuous take per scene, then cut. Keep the final under 3:45.
- Soft background music (no vocals), duck it under the voiceover.

## Judging angles this script targets
- **AI experience:** companion personality, memory with a visible label, personalised suggestions, activities tied to the rest of the app, chat history.
- **UI/UX:** calm, one action per screen, mood always face plus label, loading and empty states.
- **Thinking:** consent and control (memory switch, tone, clear), safety hand-off, no invented details.

## Known risks on recording day
- Gemini quota or timeouts (seen in local logs): record early, retake, trim.
- Cloud schema not re-run: challenges and the wellbeing save will fail. Verify before recording.
- Tone has some variance. Gentle on a first reply should be text only with one question. If Sol skips it, retake.

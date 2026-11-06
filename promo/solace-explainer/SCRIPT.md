# SCRIPT: Solace explainer v3 (Eshaan walks through every feature)

**Voice:** Eshaan clone (Chatterbox, ref E:/freelancing/youtube/techlovev/_raw/voice-ref-eshaan.wav)

Every claim matches what the app does today. Private notes and the evening chat stay on the phone; normal chat with Sol uses Google Gemini. Wellness plans and daily challenges are built (they appear inside the chat). Hindi, mood insights, a private-space lock and Google sign-in are NOT built: they appear only as "next". "Each reminder opens the right screen" is how the app is built; it is not claimed as verified on a device.

---

## Line 1: intro

    This is Solace, a calm AI companion I built for the Humanity Founders hackathon. Its mascot is Sol, a little orb. Here is everything it does.

## Line 2: onboarding

    It opens on a breathing orb, then four quick questions: your name, what brings you here, how you feel, and when you want a daily check-in.

## Line 3: account

    Create an account, or look around first with a sample journey, clearly labelled as sample data. Guests can upgrade later.

## Line 4: home

    Home is your calm hub: a greeting, your streak, your last seven days of mood, and one suggestion from Sol for what to do next.

## Line 5: check-in

    Check in once a day. Pick how you feel, name the feelings behind it, add a note if you want. It takes under a minute and earns experience points.

## Line 6: the orb

    Sol is the orb. Its colour and face follow your mood, so a rough day looks different from a good one.

## Line 7: chat

    Talk to Sol about anything. Sol is an AI, and says so. Replies come from Google Gemini and appear word by word.

## Line 8: memory

    Sol remembers earlier chats and check-ins only if you allow it. One switch turns memory on, one button clears it, and you pick a gentle or direct tone.

## Line 9: activities

    In chat, Sol offers small things: a gentle plan to tick off, a tiny challenge worth experience points, an affirmation, or a journaling prompt.

## Line 10: wellbeing

    Now and then, a one-minute wellbeing check, the five questions of the WHO-5. Sol uses your result to go gently.

## Line 11: history

    Every conversation is saved. Continue an old chat, start a new one, or delete the ones you do not want.

## Line 12: safety

    If someone says they might hurt themselves, Sol stops chatting and shows real help. Tele-MANAS, free, twenty-four seven. That check runs before any AI is called.

## Line 13: breathing

    To slow down, there is guided breathing. Four slow cycles, with a soft sound and a gentle haptic.

## Line 14: calm

    The Calm tab holds six nature sounds I made myself, a sleep timer, a meditation timer, a stopwatch, a memory game, and affirmations matched to your mood.

## Line 15: journey

    Journey shows your week, your streak, your level, and badges you earn just by showing up.

## Line 16: private

    The evening chat asks how your day was. Kept answers are encrypted on your phone and never leave it. Only if you choose Ask Sol about this, after a warning, one note goes to Gemini.

## Line 17: reminders

    Gentle reminders nudge you to check in, hear an affirmation, breathe, look after yourself, or chat in the evening, plus any you write. You choose the times, and each opens the right screen.

## Line 18: built

    Under the hood: an Expo and React Native app, a Node API, Postgres on Supabase with row level security, and Gemini through the Vercel AI SDK.

## Line 19: design

    I designed it to feel calm: a soft palette, haptics, one main action on each screen, and a kind message instead of a frozen spinner.

## Line 20: close

    Solace is a companion, not a substitute for professional care. Next: Hindi, mood insights, a lock for your private space, and Google sign in. Thanks for watching.

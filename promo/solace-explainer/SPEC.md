# SPEC: Solace explainer (Eshaan walks through every feature)

GOAL:    a judge who has never seen Solace understands every feature in the brief (mascot, natural conversations, personalisation with consent, wellness activities, chat history, reminders, check-ins, breathing, affirmations) and what is still to come, in about 3.5 minutes.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps. The voice is the clock: each scene lasts its line + 0.7 s (the line starts 0.25 s in), the closing card holds 3.2 s.
FORMAT:  one narrator (the Eshaan clone, Chatterbox), no interview. One scene per feature: a label, a two-line title, one supporting line, a small mood orb, and the real app clip in a phone frame on the right.
LOOK:    cream #FBF7F2 ground, ink #1F2924, muted #526059, sage #2F5641 for labels. Fraunces 600 for titles (104 px), Inter 800/700/600 for labels and support (34 to 42 px). The orb uses the app's mood palettes. The phone is a dark ink bezel, 457 x 952, screen 425 x 920, with the real clip inside.
REAL SCREENS: every clip is a recording of the web build in a phone-sized window (`demo-video/clips`, made by `scripts/record-demo.mjs`). They are silent; sounds in the film are added sound effects, not the app's own audio. The Private space screen is never shown (the web build prints a dev-only warning there); the evening chat flow stands in for it.
MOTION:  labels and titles land with a blur-in (expo.out 0.35 to 0.5 s); the clip fades in 0.3 s; everything leaves 0.24 s before the next scene; a whoosh on every scene change and a soft pop when the title lands.
BANNED:  invented screens; the VO sentence printed as a title; a claim about wellness plans, daily challenges, assessments or Hindi except as "next"; any "never leaves your phone" about normal chat; a save button on the in-chat affirmation card (it has none; saving is on Home).
HONESTY: reminders "open the right screen" is how the app is built; it has not been verified on an installed APK. The closing card says "A calm companion, not a substitute for professional care."
CAPTIONS: burned in at the left, one sentence per group, Inter 800 40 px on a white pill, timed by each sentence's share of the line.
SOUND:   voice at 1.0, the channel's `elevate.mp3` at 0.12 with a 2 s fade-out, effects from `gen-sfx.py` (copied from the promo project), then loudness-normalised to about -14 LUFS.
QA:      a snapshot in every scene (a title, a clip, a caption, no overlap with the phone), the closing card, and frames pulled from the rendered file.

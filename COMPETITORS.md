# Solace AI: competitors and future plan

*As of 2026-11-06. Competitor facts come from web search; most sources were review or affiliate pages, so **every price below is unverified** and must be checked on the store listing before it goes into a pitch. Items marked "to verify" were not researched.*

## 1. Where Solace sits

Solace is a calm AI companion (Sol) plus a daily mood check-in, breathing, reminders, and a private on-device space. It sits between three groups of apps:

| Group | Examples | What they sell |
|---|---|---|
| AI mental-health chat | Wysa, Woebot (consumer app closed), Youper | Structured CBT-style conversations |
| AI friend / journal | Replika, Rosebud | Companionship, memory, reflection |
| Calm content + trackers | Calm, Headspace, Finch, Daylio | Meditation audio, habits, mood stats |
| India human help | Amaha (InnerHour), YourDOST, Tele-MANAS (14416) | Licensed counsellors, free crisis line |

We compare on six dimensions: AI companion, mood tracking, calm tools, privacy model, human help, India fit.

## 2. Competitor profiles

**Wysa** (AI CBT/DBT/ACT chatbot, optional human coach; Indian origin). *Good at:* clinically framed exercises, a long track record, enterprise sales, and a human "Copilot" tier launched in 2024. *Gaps:* richer content sits behind a paywall (App Store annual about $75, unverified); chats are processed on its servers. *Learn:* structured, named techniques (breathing, reframing, grounding) make users feel guided.

**Woebot** (AI CBT chatbot). The consumer app was shut down on 30 June 2025 because of the cost of meeting FDA requirements, and it now works only through partner organisations. *Why it matters:* it left a gap for an everyday, free, honest AI companion, and it is a warning about medical-device claims. Solace must never claim to diagnose or treat.

**Replika** (AI friend). *Good at:* memory, proactive check-ins, voice and calls, a strong feeling of friendship. *Gaps:* weak privacy record (Mozilla's *Privacy Not Included* review; Italy's regulator reported a EUR 5M fine in 2025); companion-romance positioning rather than wellbeing. Paid tiers reported around $20-30/month (unverified). *Learn:* people do want a friend who remembers them and checks in.

**Youper** (AI + mood tracking). *To verify.*

**Calm** (meditation and sleep content). *Good at:* a large sleep-story and audio library, a trusted brand. *Gaps:* mostly human-recorded content, light on conversational AI, little published clinical evidence (as reported by one review). About $70/year (unverified). *Learn:* sleep audio is the stickiest content.

**Headspace** (meditation + AI companion "Ebb" + therapy). *Good at:* structured programs, a larger evidence base, and a human-care option. *Gaps:* subscription (about $70/year, unverified), a heavier product. *Learn:* Ebb asks reflective questions rather than giving advice. That is the right tone for Sol.

**Finch** (gamified self-care pet). *Good at:* habit retention, charm, a generous free tier. *Gaps:* not a conversation partner; extras are paid (reported $8-10/month, unverified). *Learn:* a creature that reacts to you drives daily return. Sol's mood-coloured orb is our version.

**Rosebud** (AI journal). *Good at:* guided prompts, weekly reports, asking questions of your own entries. *Gaps:* by its own privacy policy, journal content is sent to third-party AI providers (without identifying information), and it is paid (about $13/month, unverified). *Learn:* a weekly reflection is a strong feature.

**Daylio** (mood and habit tracker). *Good at:* very fast logging and statistics, with a free core. *Gaps:* advanced stats are paid (about $36/year, unverified); cloud backups are not end-to-end encrypted. *Learn:* simple correlations ("you feel better on days you walk") are valued.

**Amaha (formerly InnerHour), YourDOST, Tele-MANAS** (India). Amaha combines therapy, psychiatry, self-help modules and mood tracking; YourDOST focuses on counselling and corporate programs; Tele-MANAS (14416) is the free government helpline. *Good at:* licensed humans and local context. *Gaps:* sessions are paid or call-based, with little everyday AI companionship. *Learn:* human help and helplines belong one tap away, which Solace's Resources screen already does.

## 3. Feature matrix

Yes = shipped, Partial = limited, No = absent. The Solace column is verified against the code. Competitor columns are approximate: some cells come from the sources in section 9, others from general knowledge of the apps and were not confirmed by the search. Verify any cell before quoting it.

| Feature | Solace | Wysa | Replika | Headspace | Calm | Finch | Rosebud | Daylio | Amaha |
|---|---|---|---|---|---|---|---|---|---|
| AI conversation | Yes | Yes | Yes | Yes (Ebb) | Partial | No | Yes | No | No |
| Daily mood check-in | Yes | Yes | Partial | Yes | Partial | Yes | Partial | Yes | Yes |
| Streak / gamification | Yes (XP, streak) | Partial | Yes | Partial | Partial | Yes | No | Partial | No |
| Guided breathing | Yes | Yes | No | Yes | Yes | Yes | No | No | Yes |
| Meditation / sleep audio | No | Partial | No | Yes | Yes | Partial | No | No | Partial |
| Nature sounds | No (planned) | No | No | Yes | Yes | No | No | No | No |
| Structured CBT programs | No | Yes | No | Partial | No | No | No | No | Yes |
| Human therapist access | No (helplines only) | Yes (paid) | No | Yes (paid) | No | No | No | No | Yes (paid) |
| Journal / private notes | Yes (device-only) | Partial | No | No | No | Yes | Yes | Yes | Partial |
| Mood insights / stats | Partial (week strip) | Partial | No | Partial | No | Partial | Yes | Yes | Yes |
| Weekly AI reflection | No | No | No | No | No | No | Yes | No | No |
| Crisis safety layer | Yes (2-layer, 14416) | Yes | Partial | Yes | Partial | Partial | Partial | No | Yes |
| Works without an account | Yes (guest, demo) | Partial | No | No | No | Partial | No | Yes | No |
| Truly on-device private space | Yes | No | No | No | No | No | No | Partial | No |
| Regional languages (e.g. Hindi) | No | Partial | Partial | Partial | Partial | No | Partial | Partial | Yes |
| Reminders | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Voice / calls | No | No | Yes | Partial | No | No | Yes | No | Partial |
| Widgets | No | No | No | Partial | Partial | Yes | No | Yes | No |
| Data export / backup | No | Partial | Partial | Partial | Partial | Partial | Partial | Partial | Partial |

## 4. Solace today (checked against the code)

- Daily mood check-in: five faces, emotion chips, optional note, one entry per local day (`mobile/src/app/checkin.tsx`, `server/src/app.js`).
- Streak, XP and level; Home shows a skeleton while loading and a retry card instead of invented numbers.
- Sol AI chat on Gemini, streamed, with in-chat cards for breathing, affirmation, reflection and crisis help (`server/src/chat.js`).
- Two-layer safety: a regex short-circuit for explicit self-harm phrases (including curly apostrophes), plus an LLM tool for nuanced distress; Tele-MANAS 14416 and 112 (`server/src/safety.js`).
- Box breathing with haptics and a calm orb; optional UI sounds with a mute switch.
- Reminders with notification deep-links into check-in; Journey week strip; Resources with Tele-MANAS, KIRAN and 112.
- A mood-coloured, expressive orb; tagged cheer messages from a database (shared presets plus Gemini-written lines once a user has 7 or more check-ins, only with memory consent and never when a note has crisis wording).
- A Private space: notes encrypted on the phone (XChaCha20-Poly1305, key in the OS keystore), never sent anywhere, with a local crisis check and a delete-everything option.
- No account required: guest mode and a demo sandbox with sample data (clearly labelled).
- Honest AI and privacy disclosure; light theme with accessibility labels and reduced-motion support.

## 5. Our edge

1. **A privacy promise that is literally true.** The private space is encrypted on the device and never reaches a server; sharing with Sol is a separate, warned, opt-in action. Rosebud sends content to AI providers, Replika has a regulatory fine and an advertising-data finding against it, and Daylio's cloud backups are not end-to-end encrypted.
2. **No account needed.** One tap to try a populated sample journey, or start fresh as a guest.
3. **India-first crisis path.** Tele-MANAS 14416, KIRAN and 112 one tap from Home.
4. **A companion that reacts.** Colour and face follow your mood; the message follows your feelings.
5. **Calm and honest.** AI is labelled, nothing is gated behind a paywall, no dark patterns.

## 6. Gaps (what competitors do better)

| Gap | Who does it well | Why it matters for us |
|---|---|---|
| Guided meditation and sleep audio | Calm, Headspace | The stickiest content; planned as the Calm toolkit |
| Structured CBT programs | Wysa, Amaha | Gives conversations a path, builds trust |
| Human therapist / coach access | Wysa Copilot, Amaha, YourDOST, Headspace Care | Needed for anyone who is not "just stressed"; likely via partnership |
| Hindi and regional languages | Amaha, some global apps | Biggest reach lever in India (`expo-localization` is installed but unused) |
| Mood insights and correlations | Daylio, Rosebud | Turns check-ins into something worth coming back for |
| Weekly AI reflection | Rosebud | Strong retention feature; must be opt-in and consent-gated |
| Voice conversations | Replika | Natural for low-literacy or low-energy moments |
| Widgets, app lock, export, encrypted backup | Daylio and others | Basic expectations; backup matters because the private space has none |
| Evidence and clinical advisory | Headspace | Credibility with judges, schools and employers |

## 7. Roadmap

**Before the 10 Nov deadline (small, ordered by value for the demo):**
1. Finish the private friend chat (daily "how was your day", local replies, opt-in "Ask Sol about this").
2. Mood-matched affirmations (replace the static affirmation card).
3. Calm hub with nature sounds, then a meditation timer.
4. Native multicolour splash and app icon.
5. Real-phone pass and APK build (see `tasks/todo.md`).

**Next, 1-2 months:**
1. Hindi plus one more regional language.
2. On-device mood insights (mood by weekday, emotions that go together).
3. Weekly opt-in AI reflection.
4. Biometric/PIN app lock for the private space.
5. Data export.

**Later:**
1. Encrypted backup restorable with a user passphrase (keeps the "only you can read it" promise).
2. Guided meditation and sleep audio library (real recordings, licensed).
3. Human handoff: therapist directory or a partnership with an Indian provider.
4. Clinical advisory review and an outcomes study.
5. Voice mode and widgets.

## 8. Risks and honest limits

- **Prices and competitor features are unverified** and change often; re-check before pitching.
- **Medical claims.** Woebot's consumer shutdown (FDA cost) is the warning. Solace must stay "a companion, not a therapist", and keep the crisis path prominent.
- **AI cost and reliability.** Gemini free-tier limits and outages; the server falls back across models and presets keep Home useful offline.
- **No backup** for the private space means a lost phone loses the notes; this is stated in the app and is the price of the promise until encrypted backup ships.
- **Anyone who can unlock the phone and open the app** can read the private space until the app lock ships.

## 9. Sources (searched 2026-11-06; treat as indicative)

- Woebot shutdown: [STAT](https://www.statnews.com/2025/07/02/woebot-therapy-chatbot-shuts-down-founder-says-ai-moving-faster-than-regulators), [MobiHealthNews](https://www.mobihealthnews.com/news/woebot-health-shutting-down-its-app)
- Replika privacy: [Mozilla Privacy Not Included](https://www.mozillafoundation.org/privacynotincluded/replika-my-ai-friend/), [Italian regulator fine report](https://www.unionesarda.it/en/italy/replika-chatbox-huge-fine-from-the-privacy-guarantor-itd45mcb), [Replika privacy policy](https://replika.com/privacy)
- Wysa: [Wysa review (makerstack)](https://makerstack.co/reviews/wysa-review/), [App Store price tracker](https://apppricinglab.com/app/apple/1166585565)
- Rosebud: [Rosebud on the App Store](https://apps.apple.com/us/app/id6451135127), [TechCrunch funding](https://techcrunch.com/2025/06/04/rosebud-lands-6m-to-scale-its-interactive-ai-journaling-app) (pricing from a competitor's blog, unverified)
- Calm vs Headspace: [CarePaths comparison](https://carepaths.com/calm-app-vs-headspace/), [Paddle pricing note](https://paddle.com/blog/headspace-calm-pricing)
- Finch: [Android Authority review](https://cellphoneplans.androidauthority.com/CellPhones/Guides/finch-self-care-app-review), [Bustle](https://www.bustle.com/wellness/finch-app-review-features-price)
- Daylio: [App Store listing](https://apps.apple.com/nz/app/daylio-journal/id1194023242), [Intuition Labs profile](https://intuitionlabs.ai/software/telepsychiatry-digital-mental-health/mood-tracking-and-journaling/daylio)
- India: [Amaha's own comparison blog](https://www.amahahealth.com/blog/best-mental-health-wellness-counselling-apps-india) (promotional), [CB Insights Amaha vs YourDOST](https://www.cbinsights.com/compare/innerhour-vs-yourdost), [About Tele-MANAS](https://www.legacyias.com/about-tele-manas/)

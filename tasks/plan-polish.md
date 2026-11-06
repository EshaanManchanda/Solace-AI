# Polish pass (screenshot audit, 7 Nov, 390x844 web, demo account)

Covered: Home, Sol, Calm, Journey, Me, Check-in, Breathe (ready), Resources, Wellbeing.
NOT covered yet: intro, questions, sign-in, reminders, private, friend, chat/[id], sounds, meditate, memory, stopwatch, loading/error states.

## Good already
Home (greeting, streak card, week strip, cheer, affirmation), Journey (week + stats + badges), Me, Resources. Tokens are consistent: no hardcoded hex in `src/app`, text is >= 12 px.

## Findings, ranked by demo impact
- [x] P1 Check-in: most-shown flow, but 60% of the screen is empty and Sol is absent. Show Sol (mood-tinted as a face is picked) above the faces; the orb already supports `mood`.
- [x] P2 Wellbeing (WHO-5): same empty screen, no Sol. Reuse the same header treatment as P1.
- [x] P3 Sol tab empty state: bare line of text plus a large blank area. Add a gentle prompt row ("Rough day?", "Can't sleep?") that opens a chat.
- [x] P4 Breathe "Ready?": flat circles. Let the orb breathe slowly while idle (gate on reduced motion).
- [ ] P5 Calm hub: cards are plain. Small icon tint per card (sage/peach) would add warmth; low priority.
- [x] P6 Haptics sweep: Buttons, Chips and rows all buzz; added tap on reminder Remove. Error states: Home ok; Journey fixed (was showing fake zeros, no retry). Sol tab ok. Other 7 screens checked, no gaps. Intro, questions, sign-in checked, fine. Still unchecked: chat history list, meditate, memory, stopwatch. 7 Nov: server 41/41, android export ok.

## Not a bug (found while auditing)
The API container was stale (older than the badge commit), so badges showed all locked. `docker compose restart api` fixed it. After editing server code, restart the API before recording.

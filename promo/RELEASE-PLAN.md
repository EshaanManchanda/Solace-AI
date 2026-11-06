# Release plan: Solace videos, Sat 7 to Tue 10 Nov 2026

Deadline: **Tue 10 Nov, 11:59 AM**, in the Telegram **Submission thread**. Nothing here publishes anything; you post.
Capacity assumed from `CLAUDE.md`: feature freeze Mon 2 PM, Mon 2 to 8 PM is the video window. Tell me if your real hours differ.

## The week

| Day | Format | Working title | The one sentence it promises | What already exists |
|---|---|---|---|---|
| Sat 7 | **Anchor**: explainer, 16:9, 3:16 | "Solace: a calm AI companion, every feature" | Every feature in the brief, on real screens, in order. | Rendered (`promo/solace-explainer/renders/solace-explainer-v3.mp4`), script, 20 scenes, voice, captions. |
| Sun 8 | **Cheap one**: promo, 9:16, 44.8 s | "Solace: a friend who keeps your secrets" | Sol, your streak, small helpful things, and a private space that stays on your phone. | Rendered (`promo/solace-promo/renders/solace-promo-v3.mp4`). |
| Mon 9, 2 to 8 PM | **Phone recording** for the two scenes the web build can't show | "Private space and reminders, on a real phone" | The encrypted notes and a reminder that opens the right screen, on the APK. | Shot list in `DEMO-VIDEO.md` (shots 7 and 8). Swap into explainer scenes 16 and 17, re-render. |
| Mon 9, by 9 PM | **Submit** | (video + APK) | The complete submission, a day early. | APK needs `eas build -p android --profile preview` (your EAS login). |
| Tue 10 | Buffer only | | Nothing new. Fix a broken link, repost if needed. | |
| Optional | 3 Shorts from the explainer: safety, activities, private space | "Sol shows real help first" / "A tiny challenge from Sol" / "Notes that never leave your phone" | One feature each, 20 to 30 s. | None yet. Would reuse the promo template. |

## Cost and what to drop first

- Review the explainer and promo: about 45 min. Phone recording and swap-in: about 3 h. APK build and install check: about 1 h. Telegram post: 15 min. **About 5 h in total.**
- Shorts add about 3 h. **Drop them first**, then the promo. Never drop the explainer, the APK, or the phone check of reminders.

## Things to decide or fix before you post

1. **Length.** `DEMO-VIDEO.md` set a 3:00 cap; the explainer is 3:16. `HACKATHON_SUMMARY.md` states no maximum. Trim to 3:00 if you want to keep your own cap (drop scene 19, "design", about 9 s, and shorten one more).
2. **Reminders** are described as "each opens the right screen". It's how the app is built, but it is not verified on a device. Check it on the APK on Monday, or keep the wording.
3. **Web-only gaps** the clips can't show: chat delete (`Alert.alert` does nothing on web) and reminder toggles (expo-notifications throws on web). Both work-in-principle on the phone; film them there.

Ship it, or change it?


## Check-in card on Today (Dec 6, 2026, Devin's tester feedback)
- Problem: tapping a check-in buzz just landed on Today with no hint of what to do.
- Now: while a check-in is due, Today shows a midnight/gold card at the top with its name, a one-line "what to do" (morning: last night's sleep, how you feel, the body map; noon: lunch, water, any movement; evening: what's left from today), "Skip anything you don't use," and "Tap Done when you're set and the nudges stop."
- Buttons: Done (marks it done, stops the nagging) and Later (30 min snooze). Other due reminders still get the small banner that opens Reminders.
- Wording lives in HOW in src/features/reminders/DueBanner.tsx. Works however you get to Today (buzz or just opening the app).

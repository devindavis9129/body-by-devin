# Body By Devin: Sleep goal (v1, Dec 5 2026)

Goal id `sleep` ("Sleep better", 🌙). On: Today shows the Sleep card in place of the plain "Hours slept" box. Off: the plain box.

## Decisions (Devin, Dec 5)
- Log bedtime and wake time; hours are worked out (crosses midnight, rounded to 15 min).
- Target defaults to 7+ hours (CDC: adults need 7 or more). Changeable under Adjust (4 to 12, steps of 0.5).
- Optional "Aim to wake by" time. Lights-out time = wake-by minus target.
- "Anything get in the way?" chips: Caffeine late, Alcohol, Screens in bed, Ate late, Stressed, Pain, Woke up a lot. Late caffeine (2 pm+ or dinner) and evening alcohol (5 pm+ or dinner) logged on the Food card the day before show as "· from Food" automatically, so they're never tapped twice.
- "Have you tried?" opens tips grounded in AASM's 14 healthy sleep habits, CDC and CDC NIOSH, in the app's own words. Tips matching last night's chips show first ("For last night"). Each tip has a source badge; two link to Mind skills (Long-exhale, Body scan). Pain gets a "worth bringing to a doctor" line.
- Guardrail under the tips: habits are a core part of CBT-I, the most effective long-term treatment for ongoing insomnia (AASM); regular trouble sleeping, or possible insomnia, sleep apnea or restless legs, means talk to a doctor (CDC).
- Wind-down reminder (optional): Off / 30 / 45 / 60 min before lights-out, needs a wake-by time. A daily reminder "Start winding down" that opens Long-exhale. Lives on the Reminders tab (id `<userId>:sleep:winddown`, source `sleep:winddown`).
- Card is collapsible (remembers open/closed on the phone). Closed shows "7 h 15 m · aim 7+" or "Not logged yet".
- "How'd you sleep?" (1 to 5) lives on the Sleep card and writes the same score as How I feel's Sleep item, so Sleep leaves the How I feel card while this goal is on (no doubles). Turning the goal off brings it back.

## Trends
- New Sleep section (chip "Sleep"): average hours vs target and nights hitting it; wake-time steadiness (median swing in minutes, needs 4+ nights); what got in the way, with how many of those nights were rated rough.
- Worth noticing: each sleep factor is checked against that morning's Sleep and Energy ("Nights with screens in bed, Sleep was rough 4 of 5 times..."). With the goal on, "under N hours of sleep" is checked against Energy, Mood, Stress and Focus.

## Data
- DailyLog (the day you woke up): bedtime, wakeTime ("HH:MM" or ''), sleepFactors[]. sleepHours is filled in from the times. No new table; older logs and backups load with blanks.
- UserSettings: sleepTargetHours (7), sleepWakeBy (''), sleepWindDownMin (0 = off).

## Sources
- cdc-sleep, aasm-sleep, cdc-niosh-sleep added to trusted-sources.md and src/content/sources.ts (new "Sleep" category).

## Code
- src/features/sleep/: sleep.ts (rules, tips, trends helpers) + sleep.test.ts, SleepCard.tsx, SleepSettings.tsx, winddown.ts, goal.ts, sleep.css.
- Trends: SleepTrends.tsx, insights.ts (sleep factors). How I feel hides Sleep when the goal is on.

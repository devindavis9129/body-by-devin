# Body By Devin: Runner (v1, Dec 2026)

A walk-to-run plan on the Move tab that ends at running 30 minutes without stopping. Elliptical works for any session.

## Decisions
- 9 weeks, 3 plan runs a week, rest day between runs suggested. Written in-house; NHS Couch to 5K and HHS ("start low and go slow") are the references.
- Every session: 5 min warm-up walk, run/walk intervals, 5 min cool-down walk. Runs get longer, walks shorter. Weeks 7 to 9 are single runs from 20 up to 30 min.
- Timer only goes by time (no GPS). Beep + buzz at each switch, optional spoken "Run"/"Walk". Keeps the screen awake while running. Pause, skip to next, end early.
  - Web app limit: if the phone locks, the timer catches up when you come back but cues can be missed. A real phone app (Capacitor) would fix this later.
- Elliptical: "Elliptical today" switch on any session; same intervals as Push / Easy. Suggested automatically when knees are flagged on today's check-in or were sore after the last run.
- Strict weeks: 3 completed plan runs finish the week. Then "Move to week N" or "Repeat week N"; it suggests repeating when 2 or more runs felt hard or ended early. You can switch to any week from the plan list.
- Optional extra runs repeat an easier session you've already done. They count for tracking but don't move the plan.
- After each run: how it felt (Easy / Okay / Hard) and anything sore (knees, shins, calves, feet, hips, back). Saved and logged to Today as Cardio (Run or Elliptical).
- Heads-ups on the Runner screen: 5+ runs in 7 days, last 2 runs hard, ran yesterday, sore after the last run, knees sore → elliptical.

## Plan (middle part of each session)
- W1: run 1, walk 1.5, x8. W2: run 1.5, walk 2, x6. W3: (run 1.5, walk 1.5, run 3, walk 3) x2.
- W4: run 3, walk 1.5, run 5, walk 2.5, run 3, walk 1.5, run 5.
- W5: (run 6, walk 3) x3 · run 9, walk 3, run 9 · run 10, walk 3, run 10.
- W6: run 10, walk 3, run 10 · run 15, walk 3, run 8 · run 18, walk 2, run 5.
- W7: run 20 · 22 · 24. W8: 25 · 26 · 28. W9: 28 · 29 · 30.
- To tweak: PLAN in src/features/move/runner.ts.

## Data (for Trends)
- RunSession table (IndexedDB v12, schema 10): date, week, session (1 to 3, or null for extra), mode, plannedMinutes, minutes, completed, effort, sore[]. In backups.
- MovementPrefs.runner: { week, since } (since = when the current week started, so repeating resets the count).
- Trends chat: read runSessions to chart runs per week, effort, and soreness, and flag running too much.

## Built (Dec 4, 2026)
- src/features/move/: runner.ts (plan + rules), cues.ts (beep, buzz, voice, wake lock), useRunTimer.ts, RunnerScreen.tsx, RunTimerScreen.tsx, runner.test.ts. Routes /move/run and /move/run/go. Runner card on the Move home.

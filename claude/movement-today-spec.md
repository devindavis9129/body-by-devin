# Body By Devin: Movement card on Today (v1, Dec 2026)

Replaces the old Movement box (one minutes stepper + one free-text "What I did" field). The old box lumped everything into one line, got cut off, and couldn't tell the body map or Move tab what was worked.

## Decisions
- Today stays light: type, minutes, and body parts (weights/stretch) only. Anything deeper (specific exercises, sets, reps, ideas) lives in the Move library.
- Each activity is its own entry. Tapping Add puts a new line on the card, so you can log more later in the day. Total minutes at the top add up on their own.
- Three types: Cardio, Weights, Stretch.
- Cardio quick picks: Walk, Run, Bike, Chores, then any custom picks, then Other.
  - Chores counts toward movement minutes.
  - Other opens a short "What was it?" box. What you type shows on the entry (e.g. "Basketball") and is saved as a new quick pick for next time.
- Weights and Stretch open a body part picker (pick at least 1).
- Minutes step by 5 (min 5). Starts at 20 and keeps the last amount after Add.
- Each entry can be removed with an X.
- Link at the bottom: "Want ideas? Open the Move tab."
- The card only shows when the Move more goal is on. Old days logged with the free-text box show "Logged before the update: ..." instead.

## Body parts (grouped)
- Upper: Chest, Upper back, Lats, Shoulders, Biceps, Triceps, Forearms, Neck
- Core: Abs, Obliques, Lower back
- Lower: Glutes, Hips, Quads, Hamstrings, Calves
- Each maps to a Body Map zone (bodyParts.ts), e.g. Biceps/Triceps/Forearms → arms, Upper back/Lats/Lower back → back, Abs/Obliques → core.

## Talking to the Move tab and body map
- Weights entries tell the Body Map which zones were worked (one workout per day, key "movement").
- Cardio counts too (Dec 4), at 20+ minutes: Run → quads, hamstrings, calves, glutes; Bike → quads, calves, glutes; Elliptical → quads, glutes, calves, arms. Walks, chores, and Other names don't count.
- Stretch entries feed the Body Map's Stretched layer (Dec 4).
- Move to Today: the Move library calls logMovement() with a moveId, and the entry drops onto this card marked source "move" (e.g. Weights · 15 min · Shoulders).
- Each change also keeps dailyLogs.movementMinutes equal to the day's total, so History still shows minutes.

## Data
- MovementEntry: id, userId, date, type ("cardio" | "weights" | "stretch"), activity (cardio only), minutes, bodyParts[] (weights/stretch only), source ("today" | "move"), moveId (optional), createdAt, updatedAt.
- MovementPrefs (one per user): customCardio[] (names added through Other).
- IndexedDB version 9, schema version 7. Both are in backups; older backups leave movement data on the device alone.

## Goal
- move-more registered in src/features/move/goal.ts: 🏃 "Move more" / "Log cardio, weights, and stretching." No settings, so no Adjust link.

## Built (Dec 3, 2026)
- src/features/move/: bodyParts.ts, movement.ts (rules), data.ts (logMovement, removeMovement, addCustomCardio), MovementCard.tsx/.css, goal.ts, manifest.tsx, movement.test.ts.
- Data layer: movementEntries + movementPrefs tables, deleteWorkout(), useMovementEntries(), useMovementPrefs().
- DailyLogEditor shows MovementCard in place of the old box (Today and past days).

## Next
- Movement library chat: build the Move tab and add a "Log this" action that calls logMovement({ ..., moveId }).
- Body map: show "stretched lately" from stretch entries.
- Trends: read movementEntries for minutes by type and body parts over time.

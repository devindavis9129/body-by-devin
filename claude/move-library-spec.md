# Body By Devin: Move tab library (v1, Dec 2026)

The Move tab: ideas and routines. Today's Movement card stays light; anything deeper lives here. Logging a routine drops it onto Today.

## Decisions
- Floor / Middle / Ceiling means both:
  - What kind of day it is: Floor = home yoga, easy on the body; Middle = a short session at home; Ceiling = gym day.
  - Each routine has 3 versions. The day level picked on the Move home sets which version opens; you can switch inside a routine.
- The app suggests the day level each day; one tap changes it (saved for that date).
  - Middle by default. Floor when mood is 1 or 2, bloat is 4 or 5, or something hurts.
  - Ceiling is never suggested. Gym days are your call.
- "For you today" reads the body map, bloat, and mood and shows reasons as chips:
  - Stiff or sore areas get a mobility routine.
  - Areas not worked in a while get a strength routine.
  - Anything with pain (or rated "bad") is skipped.
  - Nothing to go on: Hip opener (hips and shoulders first).
- Tracking is just "done" for now (check off moves). Sets/reps/weight progress tracking is a later option.
- Routine screen:
  - Check off moves; skipped moves aren't logged.
  - Swap any move: "Same area" or "Different area" (pick any area, then a move). Swapped moves use their own dose and body parts.
  - "Use this swap every time I do this version" keeps the swap; "Go back to the original moves" clears them.
  - "How to" on each move (optional): 2 or 3 short form tips, what it works, source badge.
  - Total minutes box (starts at the version's estimate, steps by 5), then Log this.
- Log this splits by move type: one Weights line (strength moves) and one Stretch line (stretches), minutes split by how many moves each had, body parts from the checked moves. Entries show the routine name on Today.

## Content
- Written in-house in the app's own words; form and levels checked against ACE and wger. Nothing copied. Every move shows "Sources: ACE, wger."
- 6 routines, each with floor/middle/ceiling versions: Hip opener, Shoulder reset, Strong hips and glutes, Strong shoulders and back, Core and low back, Full-body loosen-up.
- ~70 moves across 10 swap areas (hips, shoulders, glutes, upper back, core, lower back, legs, chest, arms, neck), at least 3 per area. Each has kind (stretch/strength), body parts, equipment (none/band/dumbbells/gym), a default dose, and how-to tips.
- To tweak: edit src/features/move/library.ts (routine steps, doses, or add moves with the right area).

## Data
- MovementPrefs gained routineSwaps (key `<routineId>:<level>:<step index>` → move id) and dayLevel ({date, level} or null). Both are in backups.
- Routine logs use logMovement() with moveId = routine id (source "move").

## Built (Dec 3, 2026)
- src/features/move/: library.ts, routine.ts (swaps, log split), suggest.ts, useMoveContext.ts, MoveHome.tsx, RoutineScreen.tsx, LevelPicker.tsx, move.css, library.test.ts.
- Routes: /move and /move/:routineId?level=0|1|2.

## Later
- wger pictures in "How to"; exercise search (wger).
- Progress tracking option (sets/reps/weight).
- Body map "stretched lately" from Stretch entries.

# Body By Devin: Move tab library (v2, Dec 2026)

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
- Tracking is "done" (check off moves) by default; sets/reps/weight is an optional toggle per workout (see below).
- Routine screen:
  - Check off moves; skipped moves aren't logged.
  - Swap any move: "Same area" or "Different area" (pick any area, then a move). Swapped moves use their own dose and body parts.
  - "Use this swap every time I do this version" keeps the swap; "Go back to the original moves" clears them.
  - "How to" on each move (optional): 2 or 3 short form tips, what it works, source badge.
  - Total minutes box (starts at the version's estimate, steps by 5), then Log this.
- Log this splits by move type: one Weights line (strength moves) and one Stretch line (stretches), minutes split by how many moves each had, body parts from the checked moves. Entries show the routine name on Today.

## Workout builder (v2, Dec 4)
- "Build a workout" on the Move home. Goals are optional, up to 3; none = balanced full body.
  - Build strength: pick body parts (same chips as the Today card). Loosen up: same picker, stretches.
  - Quick picks: Posture reset, Low back relief, Gentle day (easy stretches only), Full body.
- Time: 10 / 20 / 30 / 45 min. Level: Floor / Middle / Ceiling (starts at the day level). Equipment: Band, Dumbbells, Gym (no-equipment moves always allowed; remembered).
- Order: easy stretches to warm up, main work taking turns between goals and body parts, stretches to finish (2 each at 30+ min).
- Only moves at or below the level's difficulty (gentle = easier stretches only); ceiling leans toward harder moves. Shuffle = new mix, same goals.
- If nothing fits a picked body part, it says so and suggests a higher level or more equipment.
- Every move tagged easier/medium/harder (DIFFICULTY map in library.ts). Every body part has at least 3 strength moves and at least one no-equipment option.

## Editing and saving
- Any built workout: Edit (add a move from any area, remove, move up/down), Swap, check-off, Log this.
- Save with a name → "My workouts" on the Move home. Saved ones: Save changes, Save as new, Delete (asks first).
- Routines: "Edit a copy" opens the routine in the editor to change and save as your own.
- Today shows the saved workout's name on entries logged from it.

## For you today (v2)
- Builds a fresh 20-min workout from goals instead of picking a fixed routine:
  - Stiff or sore areas → Loosen up those body parts.
  - Areas not worked in 4+ days (up to 2) → Build strength there (skipped on floor days).
  - Anything that hurts is left out completely.
  - Nothing to go on → Loosen up hips and shoulders.
- Same workout all day until you tap Shuffle. "Open and edit" opens it in the editor.

## Content
- Written in-house in the app's own words; form and levels checked against ACE and wger. Nothing copied. Every move shows "Sources: ACE, wger."
- 6 routines, each with floor/middle/ceiling versions: Hip opener, Shoulder reset, Strong hips and glutes, Strong shoulders and back, Core and low back, Full-body loosen-up.
- 92 moves across 10 swap areas (hips, shoulders, glutes, upper back, core, lower back, legs, chest, arms, neck), at least 3 per area. Each has kind (stretch/strength), body parts, equipment (none/band/dumbbells/gym), a default dose, and how-to tips.
- To tweak: edit src/features/move/library.ts (routine steps, doses, or add moves with the right area).

## Data
- SavedWorkout table (IndexedDB v11, schema 9): name, level, minutes, steps [{moveId, dose}]. In backups.
- MovementPrefs.equipment: the builder's equipment picks.
- MovementPrefs gained routineSwaps (key `<routineId>:<level>:<step index>` → move id) and dayLevel ({date, level} or null). Both are in backups.
- Routine logs use logMovement() with moveId = routine id (source "move").

## Built (Dec 3, 2026)
- src/features/move/: library.ts, routine.ts (swaps, log split), suggest.ts, useMoveContext.ts, MoveHome.tsx, RoutineScreen.tsx, LevelPicker.tsx, move.css, library.test.ts.
- Routes: /move and /move/:routineId?level=0|1|2.

## Built (Dec 4, 2026)
- builder.ts, BuildScreen.tsx, WorkoutEditor.tsx, SavedWorkoutScreen.tsx, parts.tsx (shared step list, move picker, log card), builder.test.ts. Routes /move/build (?today=1) and /move/w/:id.

## How to pictures (Dec 4)
- "How to" shows a wger picture under the tips, with the photographer's credit and a link to wger (their license requires the credit).
- The app searches wger on your phone (my workspace can't reach wger, so moves aren't pre-matched). It shows the first match with a picture; some search terms are tuned in WGER_TERMS (library.ts).
- "Wrong picture?" shows the other matches: pick one, pick "No picture", or go back to the first match. Saved per move in MovementPrefs.wgerPicks (move id → wger id, 0 = none).
- Needs internet the first time; searches are cached on the phone for 7 days, exercises for 30.

## Look: Berry (Dec 4)
- The Move tab has its own palette; the rest of the app stays green.
- Berry #C2417A for buttons, checkboxes, the Runner timer, and links (#8E2656). Soft berry #F9E3EC for chips and highlights.
- Cards: light berry #FCF1F5, halfway between the soft berry and white. Borders #F0D3DF.
- Page background on Move screens: pale berry-gray #F5EFF2. Dark mode has deeper versions of each.
- Lives in src/features/move/MoveTheme.tsx and moveTheme.css (wraps every Move route).

## Sets, reps and weight (Dec 5, 2026, Devin's picks)
- Optional per workout: "Track sets, reps and weight" checkbox on the Log card (routines, built and saved workouts). Remembered per workout on this phone (localStorage bbd.trackSets).
- Tracks strength moves with a reps dose ("3 x 10", "2 x 8 each side"). Timed holds and stretches stay check-off only.
- Weight in lb for dumbbell and gym moves; reps only for bodyweight and band moves.
- Each move shows "Last time: 3 × 10 @ 25 lb" and fills in from last time (or the plan with no weight the first time). Add or remove sets.
- Nudge (double progression): when the last two logs had the same weight and same reps and hit the planned reps, it says "You hit every set twice in a row. Try 2 more reps or +5 lb this time." (bodyweight: "Try 2 more reps"). Suggests only; never changes anything.
- Saved as `lifts` [{moveId, sets: [{reps, weight}]}] on the Weights movement entry. No new table; old entries and backups load fine.
- Trends > Move: "Getting stronger" card. Moves tracked 3+ times in 90 days, first vs latest (top weight × reps, or reps for bodyweight), improved first.
- Code: src/features/move/lifts.ts (+ test), SetTracker in parts.tsx, MoveTrends.tsx.

## Later
- Exercise search (wger).
- Body map "stretched lately" from Stretch entries.

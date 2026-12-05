# Body Map feature: decisions (Dec 3, 2026)

Sits at the top of the app. Purpose: show which areas were worked lately, which need attention or stretching, and let Devin check in on how his body feels.

Preview artifact: "Body Map Preview" (slug ebd1c4ce-cc17-4e90-8d3b-64cfad1d3b87). Look approved Dec 3.

## Figure
- Smooth, rounded mannequin with light muscle detail lines (one neutral outline, no male/female switch and no "body type" labels like ectomorph/endomorph)
- Front/back toggle
- 11 big zones: neck, shoulders, chest, arms, back, core, hips, glutes, quads, hamstrings, calves (head, hands, knees, feet stay near-white)
- Original art only
- Starts as just the colored body. Tapping a zone opens the check-in as a bottom sheet.
- Page background light green (lighter than the teal letters); body box a slightly darker light green

## Colors
- Resting (worked 1 to 2 days ago) = blue
- Ready (day 3) = green
- Heads-up (day 4) = pale yellow
- Neglected (day 5+) = yellow
- Feeling off (today's check-in has stiff, sore, or pain) = red, overrides training colors

## Training layer (automatic)
- Workout data comes from a "workouts" slot in the data layer. A later chat (check-in box near the bottom) fills it.
- Workout record shape: userId, date, zones worked, intensity, source

## Feeling layer (check-in)
- Tap a zone, multi-select: Fine / Stiff / Sore / Pain
- Fine clears the others; Stiff and Sore can both be picked
- Stiff, Sore, Pain each get a level: mild / moderate / bad
- Check-in record shape: userId, date, zone, fine, feel {stiff/sore/pain: level}, fu (follow-up answers), saved
- Bloat is NOT on the body; it lives in the check-in as its own item
- Saves to the same data the Tracker and Check-ins chats use (no double logging)

## Pain follow-ups (only when concerning)
- Triggered by picking Pain or any "bad" level
- Questions: achy or sharp? muscle or joint? how long (today / 2 to 7 days / over a week)? worse with movement? swelling, numbness, tingling?
- Otherwise: "Sounds like muscle soreness. Gentle stretching or light movement is fine. Stop if it turns sharp."
- Sharp, joint, over a week, or swelling/numbness/tingling: "Rest this area today, get it checked if it doesn't ease up"
- Never suggest stretching through pain. Don't promise injury prevention.

## Today's focus (card under the body)
- Rest: any pain, any "bad" level, or worked in the last 1 to 2 days
- Stretch: stiff or sore (mild/moderate), no pain
- Train: neglected first, then heads-up, skipping anything in Rest or Stretch
- Nothing flagged: "Everything looks balanced. Go with what feels good today."

## Still to do
- Move into the real app once the Foundation chat sets up the shell and data layer

## Stretched layer (Dec 4; toggle cut Dec 5)
- Dec 5 (Devin): the "Worked / Stretched" toggle is gone. The map shows worked colors only; stretching shows in Today's focus (below). The stretched colors below are kept in code (stretchStatuses) but not drawn.
- Stretched colors: purple = stretched in the last 2 days, light purple = 3 to 4 days, orange = needs a stretch (5+ days), gray-green = not logged yet. Feeling off (red) still wins.
- Comes from Stretch entries on the Movement card and Move tab routines/workouts (body parts mapped to zones).
- Today's focus: areas not stretched in 5+ days join the Stretch row, hips and shoulders first. "For you today" on the Move tab loosens up to 2 of them.

## Cardio on the training layer (Dec 4)
- Runs, bike rides, and elliptical sessions of 20+ minutes count as worked: Run → quads, hamstrings, calves, glutes; Bike → quads, calves, glutes; Elliptical → quads, glutes, calves, arms. Walks and chores don't count.

## Typing in the body map (Dec 5, 2026, Devin's picks)
- "Tell me what's going on" box at the top of the body map. Type, or use the phone keyboard's mic. Enter or "Read it."
- Read on the phone by key words (no AI, nothing leaves the phone, the typed text isn't saved). Knows body parts (zones plus knees, ankles, feet, wrists, elbows, hands, head), feelings (tight/stiff → Stiff, sore/achy → Sore, hurts/sharp/tweaked → Pain), how bad (a little → mild, really/killing me → bad, else moderate), and timing (today, yesterday, since Tuesday, for a few days, for weeks).
- Several things at once: "hip and lower back are tight, knee hurts when I walk" → three check-ins. A part with no feeling borrows the next clause's feeling, then the one before.
- Confirm screen: each part with what it heard, Fix (opens the regular check-in sheet), and ×. For pain or bad, the follow-up questions show with any answers it could tell already picked, plus the same advice box as tapping. Save makes regular check-ins (replaces today's check-in for that part, same as tapping).
- Code: src/features/bodymap/textCheck.ts (+ test), TypedCheckIn.tsx.

## Pick several (Dec 5, 2026)
- "Pick several" button next to Front / Back. Tap every area that's bothering you (front and back both count); picked areas get a dark outline. A bar shows what's picked and Next.
- Next opens one check-in sheet for all of them; Save writes the same check-in to each. Tap any area afterward to adjust it on its own. Cancel clears the picks.
- Other spots (knees, feet...) aren't on the map, so they go through typing.

## Later

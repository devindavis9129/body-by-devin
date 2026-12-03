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

## Later
- Free-talk input ("my hip's been weird since Tuesday") with AI follow-ups. Tapping only for now.

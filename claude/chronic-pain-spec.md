# Body By Devin: Ease chronic pain + finer body parts (v2, Dec 8 2026)

From tester feedback (low back and right hip issues; wants to track ups and downs to show doctors). Preview: "Ease chronic pain" artboard (https://claude.ai/artifact/LeAtqPoj3pkCSU2m8YuiUx#artboard-ChronicPain).

## Finer parts for everyone (Devin picked "light version")
- The body map keeps its big areas. Tapping an area with parts asks "Which part?" (optional, pick any): Back → Upper / Mid / Lower; shoulders, arms, hips, glutes, quads, hamstrings, calves and the knees/ankles/feet/wrists/elbows/hands spots → Left / Right (both = both).
- Typing reads parts too: "lower back", "right hip", "both knees" ("right now" isn't a side).
- Saved as BodyCheckIn.parts / SpotCheckIn.parts. Workouts and "worked lately" colors stay on the big areas.
- Code: bodymap/parts.ts (+ test), CheckInSheet, textCheck.ts, TypedCheckIn.

## Ease chronic pain goal (id chronic-pain, 🩹)
- Pick spots (grouped list with sides, plus "Your own"); Daily check-in on by default (off = card stays closed with "Log how it is").
- Today card "Chronic pain": per spot a 0 to 10 row (0 none, 10 worst; 7+ shows warm), change vs last rating, then Flare-up, What helped? (Heat, Ice, Stretching, Walk, Rest, Meds, Massage) and an optional note. "Change spots" and "Doctor report ›" links.
- Trends > Pain: per spot, bars by day for the range (7+ or flare in coral), average and direction (first half vs second half, 0.5 point change), best, worst, flare-ups, what helped on rough days, days logged; "Make a report for my doctor".
- Doctor report (/report/pain?days=14|30|90): one page per the same lines: days logged, average with first and second half, best/worst, flare-up dates, what helped on rough days, last 5 notes; labeled self-reported, not a medical record. Print (print-only layout) and Save PDF / Share (jsPDF, loaded only on tap; shares the file where the phone allows, else downloads).

## Links to other tabs (v2, Devin said yes Dec 8)
- Move "For you today": chronic spots map to Body Map zones (back spots → Back, hips → Hips, shoulders → Shoulders, knees → Quads, neck → Neck, elbows/wrists → Arms, ankles/feet → Calves; head, jaw and own spots have none). Today's rating 7+ or a flare-up = floor level and that area left out. 4 to 6, or not rated yet = gentle loosening there. 0 to 3 = a good day for gentle strength around it. Each shows a plain reason.
- Worth noticing: each spot's 0 to 10 is an outcome. Compares the average on days with vs without each factor (movement, stretching, runs, sleep, food tags, water, coping skills next day), same day and next day. Needs 4 days each side and a 1.5 point gap. Text: "Days with stretching, your lower back averaged 3 out of 10. Otherwise, 6." Also "Days your lower back was 7+" as a factor against mood, stress, energy, next-night sleep. Sick days skipped. Food stays data-only, no diet claims.
- Rough pain day (any spot 7+ or flare, today only): Mind box with Long-exhale breathing, Body scan, Dropping anchor, Solve it (plan a lighter day). Source: NCCIH.
- "What helps, and when to call a doctor" (tap to open on the card): general long-term pain tips, then one block per kind of spot (back, neck, shoulder, hip, knee, head, other) with tips, "Call a doctor if" and "Get help right away" lists. Labeled general info, not a diagnosis. Sources: NIAMS back pain, ACP 2017 low back guideline, MedlinePlus pages, NCCIH chronic pain digest (trusted-sources v11).
- Body map markers (Devin said yes Dec 8): with the goal on, each chronic spot gets a small dark circle on the mannequin with today's number ("?" if not rated), red at 7+ or a flare-up. Placed by side (your right hip is on the viewer's left from the front, right from the back). Back spots show on Back only, jaw and feet on Front only, own spots have no marker. Line under the map: "Pain spots today: Lower back 6, Right hip not rated", plus "Flip to Back to see ..." when needed. Markers don't block taps. Code: bodymap/chronicMarkers.ts (+ test), ChronicLayer.tsx.

## Data
- DailyLog.chronic: { [spotId]: { pain 0-10 | null, flare, helped[], note } }. UserSettings.chronicSpots [{id, label}] (built-in ids like lower-back, hip-r; own = c:<name>), chronicDaily (true). No new table; old logs, settings and backups load with empties.

## Code
- src/features/chronic/: chronic.ts (+ test), ChronicSettings.tsx (SpotPicker, DailyToggle), ChronicCard.tsx, ReportScreen.tsx, pdf.ts, goal.ts, index.tsx, chronic.css. Trends: PainTrends.tsx. v2: tips.ts and PainHelp.tsx (chronic), SPOT_ZONE + chronic in move/suggest.ts and useMoveContext.ts, pain outcome in trends/insights.ts and useInsights.ts.

## Later
- Health app connections (Health Connect, Apple Health, Fitbit) need the real-app (Capacitor) step. Start with activity and sleep, not medical records.

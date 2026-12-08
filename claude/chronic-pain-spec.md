# Body By Devin: Ease chronic pain + finer body parts (v1, Dec 8 2026)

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

## Data
- DailyLog.chronic: { [spotId]: { pain 0-10 | null, flare, helped[], note } }. UserSettings.chronicSpots [{id, label}] (built-in ids like lower-back, hip-r; own = c:<name>), chronicDaily (true). No new table; old logs, settings and backups load with empties.

## Code
- src/features/chronic/: chronic.ts (+ test), ChronicSettings.tsx (SpotPicker, DailyToggle), ChronicCard.tsx, ReportScreen.tsx, pdf.ts, goal.ts, index.tsx, chronic.css. Trends: PainTrends.tsx.

## Later
- Health app connections (Health Connect, Apple Health, Fitbit) need the real-app (Capacitor) step. Start with activity and sleep, not medical records.

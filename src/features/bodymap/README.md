# Body Map feature

The colored mannequin at the top of the Today screen. Tap an area to check in (Fine / Stiff / Sore / Pain), get follow-up questions when it's concerning, and see "Today's focus" (train, stretch, rest).

Built with React + TypeScript and tested in a Vite app. It has no extra packages.

## Files

| File | What it does |
|---|---|
| `BodyMap.tsx` | The whole feature: body, toggles, focus card, legend |
| `CheckInSheet.tsx` | The pop-up check-in when you tap an area |
| `logic.ts` | Rules: colors, day counts, follow-up advice, today's focus |
| `geometry.ts` | The mannequin drawing (male/female, front/back) |
| `useBodyMap.ts` | Loads and saves data for the screen |
| `data.ts` | Small adapter onto the app's shared data layer |
| `types.ts` | Record shapes shared with other features |
| `bodymap.css` | Styles, all scoped under `.bm` |

## How it's plugged in

- It sits at the top of the Today screen (`src/features/today/TodayScreen.tsx`) as `<BodyMap userId={data.getUserId()} sample />`.
- Storage goes through the app's shared data layer (`src/data`). `data.ts` here is a thin adapter. Check-ins have a userId, are included in backups, and use the `bodyCheckIns` table. Workouts use the `workouts` table.
- Dark mode follows the app's Light/Dark/Auto setting (the CSS uses `light-dark()`, so `.bm` must not set its own `color-scheme`).
- The Manrope web font was left out on purpose, to keep the app offline-friendly and private. It falls back to the phone's font.

Take `sample` off once the workout check-in box is built. Until then, `sample` shows fake training colors.

## Hooks for other chats

- **Workout check-in box (later chat):** add a `saveWorkout` method to the data layer (`DataStore` in `src/data/store.ts`) that writes `WorkoutRecord`s to the `workouts` table. The map turns blue/green/yellow from those automatically.
- **Tracker / Check-ins chats:** read `BodyCheckIn` records with `data.getBodyCheckIns(date)` (stiff/sore/pain plus levels per zone per day) instead of logging stiffness again.

## Safety rules baked in

- Pain or any "bad" rating opens the follow-up questions.
- Sharp, joint, over a week, or swelling/numbness/tingling means "rest it, and check with a doctor or physical therapist."
- It never suggests stretching through pain.

**Source:** the follow-up advice is paraphrased from the HHS Physical Activity Guidelines, 2nd ed., "Active and Safe" chapter (pp. 88 to 93), and shows a SourceBadge. It never diagnoses. Keep any new advice within what a source on `claude/trusted-sources.md` says.

# Body By Devin

A personal wellness web app (beta). A daily check-in for sleep, food, water, movement, wins, and how you feel, built to help with overall shape, mobility, bloating, inflammation, and frame of mind.

It is a phone-first Progressive Web App (PWA): add it to your home screen and it works offline. All data stays on your device.

> Body By Devin is a personal wellness tool. It is not medical advice, diagnosis, or treatment.

**Tone rules for all app text:** casual, supportive, honest, no judgment. **Never use em dashes.** (A test fails the build if one sneaks into `src/` or `index.html`.)

---

## Run it on a computer

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install      # once, to download libraries
npm run dev      # start it; open the link it prints
npm test         # run the automated checks
npm run build    # make the production version in dist/
```

`npm run dev` also prints a "Network" link. Open that on a phone on the same Wi-Fi to try it there.

## Put it on your phone (free, with GitHub Pages)

One-time setup:

1. Push this code to a GitHub repository (for example `body-by-devin`).
2. On GitHub, open the repo, then **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Go to the **Actions** tab and wait for "Deploy to GitHub Pages" to turn green (a minute or two). If it ran before step 3, click it and choose **Re-run all jobs**.
5. Your app is at `https://<your-github-username>.github.io/<repo-name>/`

After that, every push to `main` updates the app automatically.

Add it to your home screen:

- **iPhone (Safari):** open the link, tap the Share button, then **Add to Home Screen**.
- **Android (Chrome):** open the link, tap the ⋮ menu, then **Add to Home screen** or **Install app**.

When there's an update, close the app fully and open it again (sometimes twice) to get the new version.

**Back up your data now and then** (Settings → Back up my data). Data lives only on the phone, and deleting the home-screen app or clearing Safari website data erases it. On iPhone, the home-screen app and the Safari tab keep separate data, so always use the home-screen icon.

---

## How the code is organized

```
src/
  main.tsx              starts the app, turns on offline support
  styles.css            all colors and styling (light + dark)
  app/                  the shell
    App.tsx             theme, first-launch check, routes, bottom nav
    features.ts         THE list of features (nav + screens are built from it)
    featureTypes.ts     what a feature manifest looks like
    Welcome.tsx         first-launch screen
    Disclaimer.tsx      "not medical advice" note
  data/                 THE data layer (only place that touches storage)
    index.ts            what the rest of the app imports
    client.ts           picks the storage backend (swap here for cloud)
    store.ts            the DataStore interface every backend follows
    indexedDbStore.ts   on-device backend (IndexedDB via Dexie)
    types.ts            the data model
    defaults.ts         defaults, ids, cleanup of imported data
    hooks.ts            React hooks: useSettings(), useDailyLogs()
  content/              trusted sources + citations (see "Trusted sources" below)
    sources.ts          THE source registry (mirrors claude/trusted-sources.md)
    types.ts            Citation and Tip types
    SourceBadge.tsx     "Source: NIDDK" link + credit line
    ContentCard.tsx     the card every tip/exercise/food fact goes in
    guardrails.ts       "talk to a doctor if..." list + checkDoctorNudge()
  services/             the ONLY code that talks to outside APIs
    core.ts             caching, offline fallback, request limits
    fdc.ts              USDA FoodData Central (needs a free key)
    openFoodFacts.ts    Open Food Facts (ODbL: review before public launch)
    wger.ts             wger exercises (keeps author + license)
  lib/dates.ts          date helpers (local "YYYY-MM-DD" dates)
  ui/                   shared building blocks: Card, Stepper, RatingSlider, icons...
  features/
    today/              daily log (working), with the Body Map on top
    bodymap/            tappable body map check-in (see its README)
    daily-quote/        quote card on Today, interest setup, Settings > Quote interests
    goals/              Your goals picker (setup step 1, Settings > Your goals)
    smart-entry/        Enter buttons on Today's text boxes: finds workouts, sore spots, water, bloat
    water/              Water row on Today (only when the Water goal is on), opens the Water screen
    move/               Move tab (routine library, "For you today", swaps) + Movement card on Today (Move more goal); see claude/move-library-spec.md and claude/runner-spec.md
    history/            past days list (working, opened from Today)
    settings/           theme, water goal, backup/restore, about
    sources/            list of trusted sources (opened from Settings)
    food/               Food card on Today (Eat better goal): quick-tap meals, saved meals; Food tab still a placeholder; see claude/food-today-spec.md
    mind/               Mind tab (lavender and sky look): starter questions, 2 x 3 section grid, skills (long-exhale breathing so far; the rest show "Coming soon"); see claude/mind-tab-spec.md
    trends/ reminders/  placeholders ("Coming soon")
```

Tech: React + TypeScript + Vite, Dexie (IndexedDB), vite-plugin-pwa (offline), React Router with hash URLs (`/#/today`) so it works on GitHub Pages and inside a future Capacitor app without server setup.

---

## Data model

Every stored record has these fields, so adding real user accounts later needs no restructuring:

| Field | Meaning |
|---|---|
| `id` | unique id |
| `userId` | owner. Always `"local-user"` for now |
| `createdAt` / `updatedAt` | ISO timestamps |

**`dailyLogs`**: one per user per date (enforced by a unique index on `[userId+date]`).

| Field | Type | Notes |
|---|---|---|
| `date` | `"YYYY-MM-DD"` | local calendar date |
| `sleepHours` | number or null | total sleep |
| `cpapHours` | number or null | no longer shown in the app; kept for older logs |
| `meals` | text | what I ate |
| `waterCups` | number | 1 cup = 8 oz |
| `movementMinutes` | number or null | total of the day's `movementEntries`, kept in step by the Movement card |
| `movementWhat` | text | no longer shown; kept for older logs (the Movement card shows it as "Logged before the update") |
| `wins` | text | |
| `notes` | text | |
| `focus` | text | "My intention" for the day |
| `bloat` | 1 to 5 or null | lower is better |
| `stiffness` | 1 to 5 or null | lower is better |
| `mood` | 1 to 5 or null | higher is better |

`null` means "not logged", which is different from 0.

**`settings`**: one per user, id `settings:<userId>`.

| Field | Type | Notes |
|---|---|---|
| `onboardedAt` | ISO timestamp or null | set when the first-launch screen is accepted |
| `waterGoalCups` | number | default 8 |
| `theme` | `"system"`, `"light"`, `"dark"` | |

**Backup file** (Settings → Back up my data):

```json
{
  "app": "body-by-devin",
  "backupVersion": 1,
  "schemaVersion": 8,
  "exportedAt": "2026-12-03T17:00:00.000Z",
  "data": { "dailyLogs": [ ... ], "settings": [ ... ], "bodyCheckIns": [ ... ], "workouts": [ ... ],
            "quotePrefs": [ ... ], "quoteDays": [ ... ], "quoteFavorites": [ ... ], "goalPrefs": [ ... ],
            "waterSettings": [ ... ], "waterDays": [ ... ], "spotCheckIns": [ ... ], "movementEntries": [ ... ],
            "movementPrefs": [ ... ], "mealEntries": [ ... ], "foodPrefs": [ ... ] }
}
```

Restoring **replaces** all current data (after a confirm). Imported records are assigned to the current user, and missing fields are filled with defaults, so older backups keep working.

**`bodyCheckIns`**: one per user per day per body zone (id `<userId>:<date>:<zone>`). Fields: `date`, `zone` (neck, shoulders, chest, arms, back, core, hips, glutes, quads, hamstrings, calves), `fine`, `feel` (stiff/sore/pain, each mild/moderate/bad), `followUps` (answers to the pain questions), `savedAt`. Written by the Body Map.

**`workouts`**: `date`, `zones`, optional `intensity` (light/moderate/hard), `source`. Read by the Body Map; written by a future workout feature.

**`quotePrefs`**: one per user (id `quotePrefs:<userId>`). `interests`, `faiths` (only when Faith is picked), `rotation` (`"even"`). Until this exists, the app shows the interest setup right after the first-launch note.

**`quoteDays`**: one per user per local day (id `<userId>:<date>`). `date`, `quoteId`, `skips` (times "New one" was tapped). This is what keeps the quote the same all day.

**`goalPrefs`**: one per user (id `goalPrefs:<userId>`). `goals`: ids of the goal-based features that are on. Today shows a goal's card only when its goal is on.

**`waterSettings`**: one per user (id `waterSettings:<userId>`). `unit` (oz or ml), `cupSize` (in that unit), `goalCups`.

**`waterDays`**: one per user per local day (id `<userId>:<date>`). `entries`: each cup logged, `{ at, amountMl }`. Stored in mL so totals stay right if units or cup size change. The old `dailyLogs.waterCups` counter is no longer shown; its days were copied here as 8 oz cups.

**`spotCheckIns`**: how spots that aren't body map areas feel (head, elbows, wrists, hands, knees, ankles, feet), one per user per day per spot (id `<userId>:<date>:spot:<spot>`). Same answers as a body check-in. Listed under the body map as "Other spots today".

**`dailyLogs.smartRead`**: for each Today text box, the text Enter last read, so Enter only looks at new text.

**`movementEntries`**: one per thing done (Movement card on Today, or later the Move library). `date`, `type` (cardio/weights/stretch), `activity` (cardio only: Walk, Run, Bike, Chores, or a name typed through Other), `minutes`, `bodyParts` (weights and stretch only; 16 parts, each mapped to a Body Map zone in `src/features/move/bodyParts.ts`), `source` (`today` or `move`), optional `moveId`. Saving or removing one keeps two things in step: a Body Map workout per day (key `movement`, weights only) and `dailyLogs.movementMinutes`. Always log through `logMovement()` from `src/features/move` so that happens.

**`movementPrefs`**: one per user (id `movementPrefs:<userId>`). `customCardio`: names typed through Other, shown as quick picks after Walk, Run, Bike, and Chores. Backups made before these existed leave the movement data on the device alone.

**`mealEntries`**: one per meal (Food card on Today, or later the Food tab). `date`, `slot` (breakfast/lunch/dinner/snack), `name`, `tags` (protein, veggies, dairy, gluten, fried, ...), `portion` (light/regular/big), `proteinGrams` (optional), `feel` (good/bloated/sluggish/heartburn/gassy, or null for "Ask me later"). First-version meals convert when read. Log through `logMeal()` from `src/features/food`.

**`foodPrefs`**: one per user (id `foodPrefs:<userId>`). `savedMeals`: meals saved for one-tap logging ({name, tags, proteinGrams}). `open`: whether the Food card was left open. Backups made before these existed leave the food data on the device alone.

**`quoteFavorites`**: one per saved quote (id `<userId>:<quoteId>`). Restoring a backup made before Daily Quote existed leaves the quote data on the device alone.

**`cache`**: saved copies of data pulled from USDA, Open Food Facts, and wger, so lookups work offline and stay under request limits. Each record has `userId`, `key` (like `fdc:food:171688`), `sourceId`, `fetchedAt`, `expiresAt`, and `payload`. Not included in backups, since it can always be pulled again. Request counters for rate limits live here too.

### Changing the data model

1. Update the types in `src/data/types.ts` and defaults in `src/data/defaults.ts` (`emptyDailyLogFields`, `normalizeDailyLog`).
2. If you need a new table or index, add a **new** `this.version(N).stores(...)` in `indexedDbStore.ts` with an `.upgrade()` step. Never edit an existing version.
3. Bump `SCHEMA_VERSION` in `defaults.ts`.
4. Every new record type must extend `BaseRecord` (so it has `userId`).
5. Add it to `exportAll` / `importAll` so backups include it, and add a test in `indexedDbStore.test.ts`.

### Moving to the cloud later

Write a new class (for example `SupabaseStore`) that implements `DataStore` from `src/data/store.ts`, then create it in `src/data/client.ts` with the logged-in user's id. Screens don't change.

### Making it a real phone app later

Add [Capacitor](https://capacitorjs.com): `npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android`, `npx cap init` (web dir: `dist`), `npm run build`, `npx cap add ios` / `android`. The hash URLs and relative paths already work inside it.

---

## Trusted sources

`claude/trusted-sources.md` is the source of truth. `src/content/sources.ts` mirrors it, and a test fails if the two drift apart (license and use text must match exactly).

**Rules for every feature:**
- Every tip, exercise, or food fact carries a `Citation`: `sourceIds` (ids from `sources.ts`, never empty), optional `sourceUrl`, optional `attribution`.
- Show it in a `ContentCard` (from `src/content/`), which always renders a `SourceBadge`. Don't show facts without one.
- Paraphrase read-only sources (HHS, ACE, Dietary Guidelines, Harvard, NIDDK, VA) in the app's own voice and link out. Never copy their text, photos, audio, or video.
- No crash diets, no extreme restriction, no diagnosing. When NIDDK's red flags apply, point to a doctor with `checkDoctorNudge()` from `src/content/guardrails.ts`.
- New source? Add it to the doc first, then `sources.ts`.

**Pulling data (only wger, USDA, Open Food Facts):**
- Screens call `fdc`, `openFoodFacts`, or `wger` from `src/services/`. Never call `fetch()` from a screen.
- Services save results through the data layer's cache, so they work offline and fall back to older saved copies when the network fails.
- Errors are `ServiceError`s with a `kind` (`offline`, `not-found`, `rate-limited`, `missing-key`, `bad-response`) and a plain message you can show as-is.
- If a server says it's busy (502/503/504), the service waits 1.5 seconds and tries once more. Open Food Facts' name search is often busy.
- All three were checked against the real services in Dec 2026 (wger's old search address had been removed; search now uses `exerciseinfo?name__search=`).
- USDA stops at 900 requests/hour (their limit is 1,000). Open Food Facts stays under 100 lookups and 10 searches per minute.
- Results already carry their `sourceIds`, `sourceUrl`, and `attribution`, so pass them straight to `ContentCard`. For wger images, show each image's `credit` under it.
- Open Food Facts uses the ODbL share-alike license: **review before any public launch** (see the comment in `openFoodFacts.ts`).

**USDA key:** get a free key at https://api.data.gov/signup. For local use, copy `.env.example` to `.env.local` and paste it there. For the live site, add it on GitHub under **Settings → Secrets and variables → Actions → New repository secret**, named `VITE_FDC_API_KEY`, then re-run the deploy. Without a key, food lookups show a friendly "key not added yet" message. Note that this kind of key ends up visible in a website's code; that's normal for free data.gov keys, and you can make a new one anytime.

## How to add a new feature (guide for future sessions)

**Goal-based features** (Water, and later Move more, Sleep, and so on): add a `goal.ts` in the feature folder that calls `registerGoal(...)` from `src/features/goals`, then import it in `src/app/registerGoals.ts`. The goal then shows up in setup and in Settings > Your goals. On Today, show the feature's card only when `isGoalOn(goalPrefs, id)` is true. Only register a goal once its feature is built.


Example: building the real **Move** feature.

1. **Work in its folder.** Everything for the feature goes in `src/features/move/`. Screens, components, and helpers stay there. Shared pieces you reuse come from `src/ui/` and `src/lib/`.
2. **Update its manifest** in `src/features/move/index.tsx`. Replace the `ComingSoon` element with your screen(s). Add more routes if needed, all starting with `/move`:
   ```tsx
   export const moveFeature: FeatureManifest = {
     id: 'move',
     title: 'Move',
     nav: { label: 'Move', icon: MoveIcon, path: '/move', order: 30 },
     routes: [
       { path: '/move', element: <MoveHome /> },
       { path: '/move/:routineId', element: <RoutineScreen /> },
     ],
   };
   ```
3. **Brand-new feature?** Create `src/features/<name>/index.tsx` exporting a `FeatureManifest`, then add one line to the list in `src/app/features.ts`. Leave out `nav` if it shouldn't be a bottom tab. Keep the bottom nav at 6 tabs or fewer.
4. **Showing health or fitness info?** Follow "Trusted sources" above: cite it, show it in a `ContentCard`, and get outside data only through `src/services/`.
5. **Need to save data?** Never touch IndexedDB or Dexie from a feature. Add methods to the `DataStore` interface (`src/data/store.ts`), implement them in `indexedDbStore.ts`, add types to `types.ts` (extending `BaseRecord`), include them in backup export/import, and if screens need live updates add a loader in `src/data/hooks.ts`. Follow "Changing the data model" above.
6. **Style** with the existing CSS classes and color variables in `src/styles.css` (`card`, `field`, `btn`, `--accent`, etc.) so light and dark mode keep working. Keep tap targets at least 48px.
7. **Text:** casual, supportive, honest, no judgment. No em dashes. No sample data with real names.
8. **Check before pushing:** `npm test`, `npm run build`, `npx oxlint`, then try it at phone size in light and dark mode.

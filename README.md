# Body By Devin

A personal wellness web app (beta). A daily check-in for sleep, CPAP, food, water, movement, wins, and how you feel, built to help with overall shape, mobility, bloating, inflammation, and frame of mind.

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
  lib/dates.ts          date helpers (local "YYYY-MM-DD" dates)
  ui/                   shared building blocks: Card, Stepper, RatingSlider, icons...
  features/
    today/              daily log (working)
    history/            past days list (working, opened from Today)
    settings/           theme, water goal, backup/restore, about
    trends/ move/ food/ mind/ reminders/   placeholders ("Coming soon")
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
| `cpapHours` | number or null | hours with CPAP on |
| `meals` | text | what I ate |
| `waterCups` | number | 1 cup = 8 oz |
| `movementMinutes` | number or null | |
| `movementWhat` | text | |
| `wins` | text | |
| `notes` | text | |
| `focus` | text | today's focus |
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
  "schemaVersion": 1,
  "exportedAt": "2026-12-03T17:00:00.000Z",
  "data": { "dailyLogs": [ ... ], "settings": [ ... ] }
}
```

Restoring **replaces** all current data (after a confirm). Imported records are assigned to the current user, and missing fields are filled with defaults, so older backups keep working.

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

## How to add a new feature (guide for future sessions)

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
4. **Need to save data?** Never touch IndexedDB or Dexie from a feature. Add methods to the `DataStore` interface (`src/data/store.ts`), implement them in `indexedDbStore.ts`, add types to `types.ts` (extending `BaseRecord`), include them in backup export/import, and if screens need live updates add a loader in `src/data/hooks.ts`. Follow "Changing the data model" above.
5. **Style** with the existing CSS classes and color variables in `src/styles.css` (`card`, `field`, `btn`, `--accent`, etc.) so light and dark mode keep working. Keep tap targets at least 48px.
6. **Text:** casual, supportive, honest, no judgment. No em dashes. No sample data with real names.
7. **Check before pushing:** `npm test`, `npm run build`, `npx oxlint`, then try it at phone size in light and dark mode.

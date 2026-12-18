# Water Purification

An offline-first Android app for people who want to understand water purification, log water quality, plan filtration systems and keep up with filter maintenance.

No account, no backend, no cloud, no paid or AI APIs, no analytics. All data stays on the device. The Android build does not even request the INTERNET permission.

## Stack

- React 19 + TypeScript, Vite 8, Tailwind CSS 4
- react-router (HashRouter, so routes work from Capacitor's local server)
- lucide-react icons
- Capacitor 8: `@capacitor/app` (Android back button), `@capacitor/splash-screen`, `@capacitor/filesystem` + `@capacitor/share` (CSV/JSON export), core `SystemBars` (status bar style and safe areas)
- Charts are hand-written SVG. No chart, state, form or UI library, and no TanStack.

Capacitor 8 is used on purpose: Capacitor 9's CLI needs Node 24+, and 8 is the line the other apps in this project were built and tested with.

## Run and build

```bash
npm install
npm run dev            # browser preview at http://localhost:5173
npm test               # 24 unit tests (Vitest): calculators, dates, statuses, stats, validation, IndexedDB store, backup
npm run lint
npm run build          # type-check + production bundle in dist/
npm run android:sync   # build, then copy into the Android project
npm run android:open   # open in Android Studio
```

In Android Studio: wait for Gradle sync, then **Run** on a phone or emulator, or **Build > Generate Signed App Bundle / APK** for Google Play. Needs JDK 21 and Android SDK 36 (Capacitor 8 defaults: minSdk 24, target/compile 36).

Whenever you change web code, run `npm run android:sync` again before building in Android Studio.

To regenerate icons and splash screens after editing `resources/*.svg`: render them to PNG, then `npx @capacitor/assets generate --android`.

### End-to-end test

```bash
npm run build && npx vite preview --port 4173 &
node scripts/smoke-test.mjs http://localhost:4173/ ./screenshots
```

76 checks in a phone-sized Chrome window: onboarding, sources (validation, duplicates, delete cascade), measurements (validation, comma decimals, create/edit/delete/undo, sewage-odor warning), JSON restore with confirmation and safety copy, invalid backup rejection, system planner (templates, reordering, hints, disclaimer), components and schedules, completing maintenance, history, trends chart and tooltip, period comparison, dashboard, library, safety guide, glossary search, all calculators with exact expected values, reports, CSV and JSON exports, °F display, dark theme, persistence across reload and a new browser session, layouts at 320/412/768 px, clear-all, offline use, and that no request ever leaves the app.

## Features

Bottom navigation: **Home, Water Quality, Filtration, Maintenance, More**. More holds Water Sources, Knowledge Library, Water Safety Guide, Calculators, Glossary, Reports & Data and Settings.

- **Home**: source / active system / maintenance counts, latest measurement with a trend sparkline, quick actions, upcoming maintenance, recent history, tip of the day, safety-guide link.
- **Water Quality**: manual pH, TDS (mg/L), turbidity (NTU), temperature (°C or °F), appearance, odor, observations and notes, per source. Records by month, filter by source, trends chart per parameter (7 days to all time) with a shaded reference band and tap tooltip, and period comparison (this vs previous 7/30/90/365 days).
- **Filtration**: systems with name, source, description, install date, active flag and ordered stages (13 stage types, 5 starter templates, move up/down). Shown as a flow diagram (vertical on phones, wrapping row on tablets). Educational "things to consider" hints on stage order, plus the disclaimer that no combination guarantees safe water.
- **Maintenance**: components linked to a system stage or standalone, each with its own interval (days/weeks/months), expected replacement date (calculated, can be overridden) and what the interval is based on. Statuses Good / Upcoming / Due / Overdue, cycle progress bar, "Mark as completed" (replaced, cleaned, sanitized, inspected, other) which starts the next cycle, full history with undo on delete.
- **Water Sources**: tap, well, rain, river, ground, stored, bottled, other; location, date added, notes, linked records and systems.
- **Knowledge Library**: 10 methods (sediment, activated carbon, RO, UF, UV, boiling, distillation, chemical disinfection, ceramic, multi-stage), each with how it works, what it can reduce, what it cannot reliably remove, pros, cons, applications, maintenance, limitations and when it fits.
- **Water Safety Guide**: 10 topics with warnings, plus five rules shown up front.
- **Calculators**: water usage, filtration capacity, RO production and wastewater, water storage, filter replacement date. Each shows its formulas and assumptions.
- **Glossary**: 47 terms, searchable by term, synonym or definition.
- **Reports & Data**: measurement summary per source and period (shareable as text), maintenance report, CSV export (measurements, maintenance history, components), JSON backup and restore, safety copies, clear all data.
- **Settings**: system/light/dark theme, °C/°F, Upcoming window (7 to 60 days).

## Safety rules built into the content

- The app never calls water "safe". Measurements are compared with **reference ranges** (pH 6.5–8.5 and TDS ≤ 500 mg/L from US EPA secondary standards, turbidity ≤ 1 NTU from WHO guidance) that are labelled as taste, appearance and treatment-performance references, not safety limits.
- Every place that shows readings repeats that pH, TDS, turbidity, look and smell cannot establish drinking-water safety, and points to certified lab testing.
- TDS is explained as a total that does not identify contaminants. Boiling is described as not removing chemicals or heavy metals (CDC rolling-boil guidance: 1 minute, 3 minutes above about 2,000 m).
- No chemical disinfectant doses anywhere: the app tells users to follow the product label or official guidance.
- No single universal filter replacement interval: users set intervals per component from the manufacturer, their water use and local conditions.
- Sewage or chemical odors and unusual color produce do-not-drink warnings.
- The app does not use the camera or any sensor to "measure" water.

## Data

| Where | What |
|---|---|
| IndexedDB `water-purification`, stores `sources`, `measurements`, `systems`, `filters`, `maintenance` | all records, one object store per type |
| IndexedDB store `snapshots` | up to 5 safety copies taken automatically before a restore or clear-all |
| IndexedDB store `meta` | schema version |
| localStorage `water-purification:settings` | theme, temperature unit, upcoming window, onboarding flag |

- Everything is loaded once at start-up and written through on each change in a single IndexedDB transaction (deletes cascade in the same transaction). If a write fails, a red banner and toast appear.
- Every record read from storage or a backup goes through `sanitizeData()`: invalid or duplicate records and broken references are skipped and counted, not crashed on.
- Database upgrades only ever add stores, so app updates never drop data. If IndexedDB is unavailable, a localStorage fallback keeps the app usable.
- Backups are versioned JSON (`app`, `version`, `exportedAt`, `data`); a backup from a newer app version is refused.
- Measurement values are validated against meter ranges (pH 0–14, TDS 0–100,000 mg/L, turbidity 0–4,000 NTU, temperature −5–100 °C); dates cannot be in the future. Temperature is stored in °C.
- Dates are local calendar dates (`YYYY-MM-DD`) shown as "18 Dec 2026"; month arithmetic clamps (31 Jan + 1 month = 28/29 Feb).

## Structure

```
src/
  App.tsx                 routes, bottom navigation, Android back button, theme, idle preloading of screens
  components/
    ui.tsx                layout, buttons, inputs, sheets, dialogs, toasts, notices
    charts.tsx            SVG line chart with reference band + tooltip, sparkline
    FlowDiagram.tsx       system flow diagram and compact strip
    CompleteSheet.tsx     "mark maintenance as completed" sheet
    Onboarding.tsx, bits.tsx
  content/                library.ts, safety.ts, glossary.ts, tips.ts (all educational text)
  lib/
    types.ts              data model
    db.ts                 IndexedDB, transactions, safety snapshots, fallback
    store.ts              in-memory state + write-through actions, settings
    validate.ts           sanitizing, backup format
    quality.ts            reference ranges, validation, warnings, stats, period comparison
    maintenance.ts        statuses, cycles, intervals
    calc.ts               calculator maths
    systems.ts            stage-order hints
    csv.ts, share.ts, date.ts, num.ts, format.ts, constants.ts
  pages/                  one file per screen
  test/                   unit tests
scripts/smoke-test.mjs    end-to-end test
resources/                icon and splash sources
android/                  Capacitor Android project (already synced)
```

## Android

- appId `com.waterpurification.app`, label "Water Purification". Change the appId in `capacitor.config.ts` (and re-run `npx cap sync`) if you publish under your own domain; it cannot change after the first Play Store upload.
- INTERNET permission removed. Storage permissions only on Android 10 and older, for saving exports to Documents.
- `windowSoftInputMode="adjustResize"`; fields scroll into view when focused, so the keyboard does not cover them.
- Edge-to-edge with safe-area padding; status bar icons follow the light/dark theme.
- Android back button closes open sheets and dialogs first, then goes back, then returns to Home, then exits.
- Android Auto Backup is left on, so the WebView's IndexedDB is included in the user's device backup.
- Adaptive icon and light/dark splash generated from `resources/`.
- An APK was not built in the development environment (Android SDK downloads were blocked there); the `android/` project is synced and ready to open in Android Studio.

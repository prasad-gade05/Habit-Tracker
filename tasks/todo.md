# Habit Tracker Refactor — Single Scroll + Goals

## Discovery
- [x] Inspect stack: Vite + React 19 + TypeScript, Tailwind + shadcn/Radix, Zustand, Dexie (IndexedDB), date-fns, lucide-react.
- [x] Persistence: Dexie `HabitTrackerDB` v4 with `habits` + `completions`; export/import JSON currently lacks goals.
- [x] Existing views: tab-switched `SinglePageApp`; calendar dialog; analytics cards; settings with duplicate habit manager.
- [x] Local date risks found in store (`new Date("YYYY-MM-DD")`), export filename, correlations, and legacy components.

## Data & Logic
- [x] Centralize local date helpers (`getToday`, `parseLocalDate`, `toLocalDateString`, `addLocalDays`, `diffDays`).
- [x] Add `Goal` type + exact goal math (`totalDays`, status, elapsed/remaining, daily/overall/pace, day strip).
- [x] Dexie v5: add `goals` table, CRUD, cascade habitId cleanup, reset/delete-all includes goals.
- [x] Export v2 includes goals; import validates with zod, legacy backups default `goals: []`, atomic restore.
- [x] Zustand store: goals state/actions, reactive single source of truth, local-date fixes.
- [x] Harden streak helpers and analytics math for zero-data states.

## UI
- [x] Replace tabs with one scroll page + sticky frosted nav + scroll spy + scroll-margin.
- [x] Header + 4 KPI cards.
- [x] Overview: upgraded calendar (month nav, Today, dots, future dim, week strip) + habits column (filters, past-date banner, upgraded cards, goal badges).
- [x] Goals: section, filters, cards with daily/overall/pace/day strip/chips, create/edit modal with duration & date-range modes.
- [x] Analytics: trend chart (7D/30D/90D/1Y), weekly rhythm, consistency heatmap with habit filter, unified habit/streak matrix, conditional pairings strip.
- [x] Settings: theme, deleted habit recovery, data management with counts, danger zone.
- [x] Remove redundant widgets from rendered UI; move deleted habits to Settings.
- [x] Fix calendar selected-day pill, heatmap month labels/overflow, misleading empty states.
- [x] Light/dark + desktop/tablet/mobile polish.

## Verification
- [x] `pnpm exec tsc -p tsconfig.app.json --noEmit`
- [x] `pnpm run lint`
- [x] `pnpm run test:run` — 7 files / 163 tests passed.
- [x] `pnpm run build`
- [x] Add tests for local dates (`dateUtils.test.ts`), inclusive goal duration/status/pace (`goalUtils.test.ts`, 18 tests), analytics helpers (`analyticsUtils.test.ts`, 23 tests), legacy import validation (`backupSchema.test.ts`, 13 tests).
- [ ] Manual audit of zero-completion states, persistence, export/delete/import round trip.

## Review / Audit Notes
- `formatGoalSummary("2026-11-26", 45)` verified as `Active for 45 days: Nov 26, 2026 → Jan 9, 2027`.
- `getGoalMetrics` uses `endDate` for completed goals and `startDate` for upcoming goals for daily snapshot; overall remains `totalDays * activeLinkedHabits.length`.
- Paused habits excluded from daily/overall/pace denominators and clearly labelled via `pausedHabits`/`activeLinkedHabits`.
- Deleted habits excluded from goal links and all denominators.
- `getGoalTotalDays` is inclusive (`diffDays + 1`), so Nov 26 → Jan 9 spans 45 days.
- All local-timezone date shifts centralized in `src/utils/dateUtils.ts`; no `toISOString().split("T")[0]` or `new Date("YYYY-MM-DD")` in app paths.
- Tests cover boundary days-of-week schedules (Mondays-only habit cells), completed/upcoming reference dates, weekly rhythm with no data, pairings sorted by rate with limit, and backup schema validation (legacy defaults, invalid dates, backwards goals).

## UI Polish (post-images review)
- Header made minimal: removed eyebrow ("LOCAL-FIRST HABIT TRACKING"), removed long description paragraph, kept short subtitle + title + Today pill.
- Main container widened from `max-w-6xl` to `max-w-7xl` (both header and main) to reduce empty side margins on desktop.
- Goals section grid changed from `xl:grid-cols-2` to `sm:grid-cols-2 lg:grid-cols-3` + `justify-items-center` so goal cards center in their cells instead of stranding on the left.
- Settings outer grid removed `items-start` (restores default `stretch`) so the "Deleted habits" card stretches to match the taller "Danger zone" card in the same row, eliminating the gap below it.

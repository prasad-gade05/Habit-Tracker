# Habit Tracker Refactor — Lessons Learned

## Local dates
- Never use `new Date("YYYY-MM-DD")` or `toISOString().split("T")[0]` in app paths — they are UTC-relative and can shift a day in negative-offset timezones.
- Always use `parseLocalDate` / `addLocalDays` / `diffDays` (in `src/utils/dateUtils.ts`) which parse YYYY-MM-DD as local midnight via `new Date(year, month - 1, day)`.
- Even helper refines like `formatLocalDate` should feed `parseLocalDate`, not `new Date(dateString)`, to keep day boundaries exact across DST transitions.

## Goal math
- `getGoalTotalDays` is inclusive: `diffDays(endDate, startDate) + 1`. Two dates one day apart = 2 days.
- For completed goals, the daily reference snapshot uses `goal.endDate`; for upcoming goals it uses `goal.startDate`; otherwise `today`. Completed-actions denominators count all elapsed days through `min(today, endDate)`.
- Paused habits must be excluded from *every* denominator (daily, overall, pace, day cells) and labelled separately so a paused habit never makes a goal impossible.
- Deleted habits must be excluded from goal links and all denominators.
- `formatGoalSummary("2026-11-26", 45)` must produce `Active for 45 days: Nov 26, 2026 → Jan 9, 2027` (end date is `addLocalDays(start, days - 1)`).

## Weekly rhythm / pairings
- Weekdays with no scheduled habits must stay `hasData: false` rather than showing 0% — otherwise zero-data states invent insights.
- When no weekday has data, `bestDay`, `quietestDay`, `weekendAverage`, and `weekdayAverage` must all be `null` (guarded insights).
- `getHabitPairings` requires at least 7 shared scheduled days AND `togetherDays > 0` before emitting a pairing.

## Backup / import validation
- `backupSchema` defaults `goals: []` for legacy backups so old restore never breaks.
- Import must validate with zod *before* starting the Dexie transaction; invalid files fail without clearing current data.
- `goalBackupSchema` requires `endDate >= startDate` and clamps goal names to 60 chars.

## Testing
- Vitest `pool: "threads"` with `singleThread: true` resolves the prior fork timeout; run `pnpm run test:run`.
- All tests run in node environment; `db.test.ts` requires IndexedDB and is excluded from vitest config.
- Long-streak test must drive dates via `addLocalDays('2025-01-30', -i)` with `currentDate = '2025-01-30'` to avoid timezone/daylight-savings drift.

## Verification order
`tsc` → `lint` → `test:run` → `build`. Build emits a chunk-size warning (>500 kB) but no errors.

## Manual audit still open
- Empty/zero-completion states, persistence, export/delete/import round trip, both themes, mobile/tablet/desktop breakpoints.

import {
  Habit,
  Completion,
  addLocalDays,
  diffDays,
  getToday,
  isHabitActiveOnDateString,
  isHabitExpiredOnDate,
  isHabitPausedOnDate,
  toStoredLocalDate,
} from "./dateUtils";

export interface HabitWithStreak extends Habit {
  currentStreak: number;
  isCompletedToday: boolean;
}

const getCompletedDates = (
  habitId: string,
  completions: Completion[]
): Set<string> =>
  new Set(
    completions
      .filter((completion) => completion.habitId === habitId)
      .map((completion) => completion.date)
  );

/**
 * Current streak for a habit, measured in completed scheduled days.
 *
 * An unfinished today does not break the streak until the day is over.
 * Non-scheduled days are skipped rather than counted or treated as misses.
 */
export const calculateHabitStreak = (
  habit: Habit,
  completions: Completion[],
  currentDate: string = getToday()
): number => {
  if (habit.isDeleted) return 0;
  if (isHabitPausedOnDate(habit, currentDate)) return 0;
  if (isHabitExpiredOnDate(habit, currentDate)) return 0;

  const completedDates = getCompletedDates(habit.id, completions);
  const createdDate = toStoredLocalDate(habit.createdAt);
  let cursor = currentDate;
  let streak = 0;
  let firstDay = true;

  for (let checked = 0; checked < 365; checked++) {
    if (createdDate && cursor < createdDate) break;

    if (isHabitActiveOnDateString(habit, cursor)) {
      if (completedDates.has(cursor)) {
        streak += 1;
      } else if (!firstDay) {
        break;
      }
    }

    firstDay = false;
    cursor = addLocalDays(cursor, -1);
  }

  return streak;
};

/** Longest run of completed scheduled days in the habit's recorded history. */
export const calculateBestHabitStreak = (
  habit: Habit,
  completions: Completion[],
  currentDate: string = getToday()
): number => {
  if (habit.isDeleted) return 0;

  const completedDates = getCompletedDates(habit.id, completions);
  if (completedDates.size === 0) return 0;

  const createdDate = toStoredLocalDate(habit.createdAt);
  const earliestCompletion = [...completedDates].sort()[0];
  const earliest = createdDate
    ? createdDate < earliestCompletion
      ? createdDate
      : earliestCompletion
    : earliestCompletion;

  const lookbackLimit = addLocalDays(currentDate, -1825);
  const startDate = earliest < lookbackLimit ? lookbackLimit : earliest;
  const totalDays = diffDays(currentDate, startDate);
  if (totalDays < 0) return 0;

  let best = 0;
  let current = 0;

  for (let offset = 0; offset <= totalDays; offset++) {
    const date = addLocalDays(startDate, offset);
    if (!isHabitActiveOnDateString(habit, date)) continue;
    if (completedDates.has(date)) {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }

  return best;
};

export const isHabitCompletedToday = (
  habitId: string,
  completions: Completion[],
  currentDate: string = getToday()
): boolean => {
  return completions.some(
    (completion) =>
      completion.habitId === habitId && completion.date === currentDate
  );
};

export const getStreakBadgeColor = (streak: number): string => {
  if (streak === 0) return "bg-gray-100 text-gray-600 border-gray-200";
  if (streak <= 5) return "bg-orange-100 text-orange-700 border-orange-200";
  if (streak <= 20) return "bg-orange-200 text-orange-800 border-orange-300";
  return "bg-red-200 text-red-800 border-red-300";
};

export const getStreakEmoji = (streak: number): string => {
  if (streak === 0) return "💤";
  if (streak <= 3) return "🔥";
  if (streak <= 7) return "🔥🔥";
  if (streak <= 14) return "🔥🔥🔥";
  if (streak <= 30) return "🔥🔥🔥🔥";
  return "🔥🔥🔥🔥🔥";
};

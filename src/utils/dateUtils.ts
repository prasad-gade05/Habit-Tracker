import {
  format,
  subDays,
  isSameDay,
  parseISO,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
} from "date-fns";

export interface Habit {
  id: string;
  name: string;
  description?: string;
  color?: string;
  createdAt: string; // ISO string
  daysOfWeek?: number[]; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday. If undefined, habit is active on all days
  isTemporary?: boolean;
  durationDays?: number;
  endDate?: string; // local YYYY-MM-DD
  isDeleted?: boolean;
  deletedAt?: string; // ISO string
  isPaused?: boolean;
  pausedUntil?: string; // local YYYY-MM-DD
}

export interface Completion {
  id: string;
  habitId: string;
  date: string; // local YYYY-MM-DD
}

const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Parse a local calendar date without going through UTC.
 * `new Date("2026-11-26")` is parsed as UTC midnight and can shift a day
 * in negative-offset timezones. This helper always returns local midnight.
 */
export const parseLocalDate = (dateString: string): Date => {
  const match = LOCAL_DATE_PATTERN.exec(dateString);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    return new Date(year, month - 1, day, 0, 0, 0, 0);
  }

  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(NaN);
  }
  return new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
    0,
    0,
    0,
    0
  );
};

/** Format a Date as a local YYYY-MM-DD string. */
export const toLocalDateString = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getToday = (): string => toLocalDateString(new Date());

export const addLocalDays = (dateString: string, days: number): string => {
  const date = parseLocalDate(dateString);
  date.setDate(date.getDate() + days);
  return toLocalDateString(date);
};

/** Exact integer calendar-day difference: diffDays("2027-01-09", "2026-11-26") === 44. */
export const diffDays = (laterDate: string, earlierDate: string): number => {
  const later = parseLocalDate(laterDate).getTime();
  const earlier = parseLocalDate(earlierDate).getTime();
  if (Number.isNaN(later) || Number.isNaN(earlier)) return 0;
  return Math.round((later - earlier) / 86_400_000);
};

export const isLocalDateBefore = (a: string, b: string): boolean =>
  diffDays(a, b) < 0;

export const isLocalDateAfter = (a: string, b: string): boolean =>
  diffDays(a, b) > 0;

export const formatLocalDate = (dateString: string, pattern: string): string =>
  format(parseLocalDate(dateString), pattern);

/** Normalise a stored ISO timestamp or date-only value to local YYYY-MM-DD. */
export const toStoredLocalDate = (value?: string): string | undefined => {
  if (!value) return undefined;
  if (LOCAL_DATE_PATTERN.test(value)) {
    return value.slice(0, 10);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return toLocalDateString(parsed);
};

export const getLast365Days = (): string[] => {
  const days: string[] = [];
  const today = getToday();
  for (let i = 364; i >= 0; i--) {
    days.push(addLocalDays(today, -i));
  }
  return days;
};

export const getCompletionsForDate = (
  completions: Completion[],
  date: string
): Completion[] => {
  return completions.filter((completion) => completion.date === date);
};

export const isHabitCompletedOnDate = (
  habitId: string,
  completions: Completion[],
  date: string
): boolean => {
  return completions.some(
    (completion) => completion.habitId === habitId && completion.date === date
  );
};

export const isHabitPausedOnDate = (habit: Habit, date: string): boolean => {
  if (!habit.isPaused) return false;
  if (!habit.pausedUntil) return true;
  return date <= habit.pausedUntil;
};

export const isHabitExpiredOnDate = (habit: Habit, date: string): boolean => {
  if (!habit.isTemporary || !habit.endDate) return false;
  return date > habit.endDate;
};

export const isHabitActiveOnDate = (habit: Habit, date: Date): boolean => {
  const dateString = toLocalDateString(date);

  if (habit.isDeleted) {
    return false;
  }

  const createdAt = toStoredLocalDate(habit.createdAt);
  if (createdAt && dateString < createdAt) {
    return false;
  }

  if (isHabitPausedOnDate(habit, dateString)) {
    return false;
  }

  if (isHabitExpiredOnDate(habit, dateString)) {
    return false;
  }

  if (!habit.daysOfWeek || habit.daysOfWeek.length === 0) {
    return true;
  }

  return habit.daysOfWeek.includes(date.getDay());
};

export const isHabitActiveOnDateString = (
  habit: Habit,
  date: string
): boolean => isHabitActiveOnDate(habit, parseLocalDate(date));

export const getCompletionPercentageForDate = (
  habits: Habit[],
  completions: Completion[],
  date: string
): number => {
  const activeHabits = habits.filter((habit) =>
    isHabitActiveOnDateString(habit, date)
  );

  if (activeHabits.length === 0) return 0;

  const completionsForDate = getCompletionsForDate(completions, date);
  const completedHabits = activeHabits.filter((habit) =>
    completionsForDate.some((completion) => completion.habitId === habit.id)
  ).length;

  return Math.round((completedHabits / activeHabits.length) * 100);
};

export const getWeekDays = (startDate: Date): Date[] => {
  const start = startOfWeek(startDate, { weekStartsOn: 0 }); // Sunday as start
  const end = endOfWeek(startDate, { weekStartsOn: 0 });
  return eachDayOfInterval({ start, end });
};

export const getWeekDaysMonday = (startDate: Date): Date[] => {
  const start = startOfWeek(startDate, { weekStartsOn: 1 });
  const end = endOfWeek(startDate, { weekStartsOn: 1 });
  return eachDayOfInterval({ start, end });
};

export const formatDateForDisplay = (dateString: string): string => {
  const date = parseLocalDate(dateString);
  return format(date, "EEEE, MMMM d, yyyy");
};

export const isDateInRange = (
  date: Date,
  startDate: Date,
  endDate: Date
): boolean => {
  return !isLocalDateBefore(
    toLocalDateString(date),
    toLocalDateString(startDate)
  ) && !isLocalDateAfter(toLocalDateString(date), toLocalDateString(endDate));
};

// Re-export a couple of date-fns helpers that older components already use.
export { subDays, isSameDay, parseISO };

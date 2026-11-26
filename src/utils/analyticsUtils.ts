import {
  Completion,
  Habit,
  addLocalDays,
  diffDays,
  getToday,
  isHabitActiveOnDateString,
  parseLocalDate,
} from "./dateUtils";

export interface DayStats {
  date: string;
  active: number;
  completed: number;
  percent: number;
  hasData: boolean;
}

export interface RangeSummary {
  days: DayStats[];
  activeDays: number;
  totalCompleted: number;
  averagePercent: number;
  bestDay: DayStats | null;
}

export interface RhythmDay {
  day: number;
  label: string;
  shortLabel: string;
  percent: number;
  trackedDays: number;
  hasData: boolean;
}

export interface HabitPairing {
  habitA: Habit;
  habitB: Habit;
  sharedDays: number;
  togetherDays: number;
  rate: number;
}

const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const getActiveHabits = (habits: Habit[]): Habit[] =>
  habits.filter((habit) => !habit.isDeleted);

export const getDayStats = (
  habits: Habit[],
  completions: Completion[],
  date: string,
  habitId?: string
): DayStats => {
  const activeHabits = habits.filter(
    (habit) =>
      !habit.isDeleted &&
      (!habitId || habit.id === habitId) &&
      isHabitActiveOnDateString(habit, date)
  );

  if (activeHabits.length === 0) {
    return {
      date,
      active: 0,
      completed: 0,
      percent: 0,
      hasData: false,
    };
  }

  const completedIds = new Set(
    completions
      .filter((completion) => completion.date === date)
      .map((completion) => completion.habitId)
  );
  const completed = activeHabits.filter((habit) =>
    completedIds.has(habit.id)
  ).length;

  return {
    date,
    active: activeHabits.length,
    completed,
    percent: Math.round((completed / activeHabits.length) * 100),
    hasData: true,
  };
};

export const getDailyStats = (
  habits: Habit[],
  completions: Completion[],
  startDate: string,
  endDate: string,
  habitId?: string
): DayStats[] => {
  const total = diffDays(endDate, startDate);
  if (total < 0) return [];

  const days: DayStats[] = [];
  for (let offset = 0; offset <= total; offset++) {
    days.push(
      getDayStats(
        habits,
        completions,
        addLocalDays(startDate, offset),
        habitId
      )
    );
  }
  return days;
};

export const summarizeDailyStats = (days: DayStats[]): RangeSummary => {
  const tracked = days.filter((day) => day.hasData);
  const totalCompleted = tracked.reduce(
    (sum, day) => sum + day.completed,
    0
  );
  const averagePercent =
    tracked.length > 0
      ? Math.round(
          tracked.reduce((sum, day) => sum + day.percent, 0) / tracked.length
        )
      : 0;

  let bestDay: DayStats | null = null;
  for (const day of tracked) {
    if (!bestDay || day.percent > bestDay.percent) {
      bestDay = day;
    }
  }

  return {
    days,
    activeDays: tracked.length,
    totalCompleted,
    averagePercent,
    bestDay,
  };
};

export const getWeeklyRhythm = (
  habits: Habit[],
  completions: Completion[],
  days = 30,
  today = getToday()
): {
  days: RhythmDay[];
  bestDay: RhythmDay | null;
  quietestDay: RhythmDay | null;
  weekendAverage: number | null;
  weekdayAverage: number | null;
  trackedDays: number;
} => {
  const startDate = addLocalDays(today, -(days - 1));
  const stats = getDailyStats(habits, completions, startDate, today);

  const buckets = new Map<
    number,
    { totalPercent: number; trackedDays: number }
  >();
  for (const day of stats) {
    if (!day.hasData) continue;
    const dayOfWeek = parseLocalDate(day.date).getDay();
    const bucket = buckets.get(dayOfWeek) ?? {
      totalPercent: 0,
      trackedDays: 0,
    };
    bucket.totalPercent += day.percent;
    bucket.trackedDays += 1;
    buckets.set(dayOfWeek, bucket);
  }

  const rhythmDays: RhythmDay[] = WEEKDAY_ORDER.map((day) => {
    const bucket = buckets.get(day);
    const trackedDays = bucket?.trackedDays ?? 0;
    return {
      day,
      label: WEEKDAY_LABELS[day],
      shortLabel: WEEKDAY_SHORT[day],
      percent:
        trackedDays > 0
          ? Math.round((bucket?.totalPercent ?? 0) / trackedDays)
          : 0,
      trackedDays,
      hasData: trackedDays > 0,
    };
  });

  const withData = rhythmDays.filter((day) => day.hasData);
  let bestDay: RhythmDay | null = null;
  let quietestDay: RhythmDay | null = null;
  for (const day of withData) {
    if (!bestDay || day.percent > bestDay.percent) bestDay = day;
    if (!quietestDay || day.percent < quietestDay.percent) quietestDay = day;
  }

  const average = (values: RhythmDay[]): number | null => {
    const present = values.filter((day) => day.hasData);
    if (present.length === 0) return null;
    return Math.round(
      present.reduce((sum, day) => sum + day.percent, 0) / present.length
    );
  };

  return {
    days: rhythmDays,
    bestDay,
    quietestDay,
    weekendAverage: average(
      rhythmDays.filter((day) => day.day === 0 || day.day === 6)
    ),
    weekdayAverage: average(
      rhythmDays.filter((day) => day.day >= 1 && day.day <= 5)
    ),
    trackedDays: withData.length,
  };
};

export interface HabitDot {
  date: string;
  scheduled: boolean;
  completed: boolean;
}

export const getHabitDots = (
  habit: Habit,
  completions: Completion[],
  days = 30,
  today = getToday()
): HabitDot[] => {
  const completedDates = new Set(
    completions
      .filter((completion) => completion.habitId === habit.id)
      .map((completion) => completion.date)
  );
  const startDate = addLocalDays(today, -(days - 1));

  return Array.from({ length: days }, (_, index) => {
    const date = addLocalDays(startDate, index);
    const scheduled = isHabitActiveOnDateString(habit, date);
    return {
      date,
      scheduled,
      completed: scheduled && completedDates.has(date),
    };
  });
};

export const getHabitPairings = (
  habits: Habit[],
  completions: Completion[],
  days = 60,
  today = getToday(),
  limit = 3
): HabitPairing[] => {
  const activeHabits = getActiveHabits(habits);
  if (activeHabits.length < 2) return [];

  const startDate = addLocalDays(today, -(days - 1));
  const dates = Array.from({ length: days }, (_, index) =>
    addLocalDays(startDate, index)
  );
  const completionKeys = new Set(
    completions.map((completion) => `${completion.habitId}|${completion.date}`)
  );

  const pairings: HabitPairing[] = [];
  for (let i = 0; i < activeHabits.length; i++) {
    for (let j = i + 1; j < activeHabits.length; j++) {
      const habitA = activeHabits[i];
      const habitB = activeHabits[j];
      let sharedDays = 0;
      let togetherDays = 0;

      for (const date of dates) {
        if (
          !isHabitActiveOnDateString(habitA, date) ||
          !isHabitActiveOnDateString(habitB, date)
        ) {
          continue;
        }
        sharedDays += 1;
        if (
          completionKeys.has(`${habitA.id}|${date}`) &&
          completionKeys.has(`${habitB.id}|${date}`)
        ) {
          togetherDays += 1;
        }
      }

      if (sharedDays < 7 || togetherDays === 0) continue;
      pairings.push({
        habitA,
        habitB,
        sharedDays,
        togetherDays,
        rate: Math.round((togetherDays / sharedDays) * 100),
      });
    }
  }

  return pairings
    .sort((a, b) => b.rate - a.rate || b.togetherDays - a.togetherDays)
    .slice(0, limit);
};

export const getPairingLabel = (rate: number): string => {
  if (rate >= 70) return "Often together";
  if (rate >= 40) return "Sometimes together";
  return "Rarely together";
};

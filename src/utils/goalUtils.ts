import {
  Completion,
  Habit,
  addLocalDays,
  diffDays,
  formatLocalDate,
  getToday,
  isHabitActiveOnDateString,
  isHabitPausedOnDate,
} from "./dateUtils";

export interface Goal {
  id: string;
  name: string;
  color: string;
  startDate: string; // local YYYY-MM-DD
  endDate: string; // local YYYY-MM-DD, inclusive
  habitIds: string[];
  createdAt: string;
  updatedAt: string;
}

export type GoalStatus = "upcoming" | "active" | "completed";

export interface GoalDayCell {
  date: string;
  completed: number;
  target: number;
  percent: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface GoalMetrics {
  totalDays: number;
  status: GoalStatus;
  daysElapsed: number;
  daysRemaining: number;
  daysUntilStart: number;
  linkedHabits: Habit[];
  pausedHabits: Habit[];
  dailyHabits: Habit[];
  dailyTarget: number;
  dailyCompleted: number;
  dailyPercent: number;
  completedActions: number;
  totalTargetActions: number;
  overallPercent: number;
  expectedActionsToDate: number;
  pacePercent: number;
  dayCells: GoalDayCell[];
}

export const getGoalTotalDays = (goal: Pick<Goal, "startDate" | "endDate">) =>
  diffDays(goal.endDate, goal.startDate) + 1;

export const getGoalStatus = (
  goal: Pick<Goal, "startDate" | "endDate">,
  today = getToday()
): GoalStatus => {
  if (today < goal.startDate) return "upcoming";
  if (today > goal.endDate) return "completed";
  return "active";
};

export const getGoalLinkedHabits = (goal: Goal, habits: Habit[]): Habit[] => {
  const linkedIds = new Set(goal.habitIds);
  return habits.filter((habit) => !habit.isDeleted && linkedIds.has(habit.id));
};

/**
 * Goal progress math.
 *
 * Overall progress follows the spec: completedActions / (totalDays * linkedHabits).
 * Paused habits are excluded consistently from denominators (and clearly labelled)
 * so a paused habit can never make a goal impossible to complete.
 */
export const getGoalMetrics = (
  goal: Goal,
  habits: Habit[],
  completions: Completion[],
  today = getToday()
): GoalMetrics => {
  const totalDays = getGoalTotalDays(goal);
  const status = getGoalStatus(goal, today);

  const linkedHabits = getGoalLinkedHabits(goal, habits);
  const pausedHabits = linkedHabits.filter((habit) =>
    isHabitPausedOnDate(habit, today)
  );
  const activeLinkedHabits = linkedHabits.filter(
    (habit) => !isHabitPausedOnDate(habit, today)
  );

  const daysElapsed =
    status === "upcoming"
      ? 0
      : status === "completed"
        ? totalDays
        : diffDays(today, goal.startDate) + 1;
  const daysRemaining =
    status === "upcoming"
      ? totalDays
      : status === "completed"
        ? 0
        : diffDays(goal.endDate, today) + 1;
  const daysUntilStart =
    status === "upcoming" ? diffDays(goal.startDate, today) : 0;

  const completionKeys = new Set(
    completions.map((completion) => `${completion.habitId}|${completion.date}`)
  );

  const referenceDate =
    status === "completed"
      ? goal.endDate
      : status === "upcoming"
        ? goal.startDate
        : today;
  const dailyHabits = activeLinkedHabits.filter((habit) =>
    isHabitActiveOnDateString(habit, referenceDate)
  );
  const dailyTarget = dailyHabits.length;
  const dailyCompleted = dailyHabits.filter((habit) =>
    completionKeys.has(`${habit.id}|${referenceDate}`)
  ).length;
  const dailyPercent =
    dailyTarget > 0 ? Math.round((dailyCompleted / dailyTarget) * 100) : 0;

  const lastCountedDate =
    status === "upcoming" ? null : today < goal.endDate ? today : goal.endDate;

  let completedActions = 0;
  const dayCells: GoalDayCell[] = [];

  for (let offset = 0; offset < totalDays; offset++) {
    const date = addLocalDays(goal.startDate, offset);
    const habitsDue = activeLinkedHabits.filter((habit) =>
      isHabitActiveOnDateString(habit, date)
    );
    const completedForDay = habitsDue.filter((habit) =>
      completionKeys.has(`${habit.id}|${date}`)
    ).length;

    if (lastCountedDate && date <= lastCountedDate) {
      completedActions += completedForDay;
    }

    dayCells.push({
      date,
      completed: completedForDay,
      target: habitsDue.length,
      percent:
        habitsDue.length > 0
          ? Math.round((completedForDay / habitsDue.length) * 100)
          : 0,
      isToday: date === today,
      isFuture: date > today,
    });
  }

  const totalTargetActions = totalDays * activeLinkedHabits.length;
  const overallPercent =
    totalTargetActions > 0
      ? Math.round((completedActions / totalTargetActions) * 100)
      : 0;

  const expectedActionsToDate = daysElapsed * activeLinkedHabits.length;
  const pacePercent =
    expectedActionsToDate > 0
      ? Math.round((completedActions / expectedActionsToDate) * 100)
      : 0;

  return {
    totalDays,
    status,
    daysElapsed,
    daysRemaining,
    daysUntilStart,
    linkedHabits,
    pausedHabits,
    dailyHabits,
    dailyTarget,
    dailyCompleted,
    dailyPercent,
    completedActions,
    totalTargetActions,
    overallPercent,
    expectedActionsToDate,
    pacePercent,
    dayCells,
  };
};

export const getGoalTimeLabel = (metrics: GoalMetrics): string => {
  if (metrics.status === "upcoming") {
    return `Starts in ${metrics.daysUntilStart}d • ${metrics.totalDays} days total`;
  }
  if (metrics.status === "completed") {
    return "Completed • 0 days remaining";
  }
  return `Day ${metrics.daysElapsed} of ${metrics.totalDays} • ${
    metrics.daysRemaining === 1
      ? "Last day!"
      : `${metrics.daysRemaining} days remaining`
  }`;
};

export const getGoalDateSpan = (goal: Goal): string => {
  const start = formatLocalDate(goal.startDate, "MMM d");
  const end = formatLocalDate(
    goal.endDate,
    goal.startDate.slice(0, 4) === goal.endDate.slice(0, 4)
      ? "MMM d"
      : "MMM d, yyyy"
  );
  return `${start} – ${end} • ${getGoalTotalDays(goal)} days`;
};

export const getGoalDailyLabel = (metrics: GoalMetrics): string => {
  if (metrics.status === "upcoming") {
    const start = metrics.dayCells[0]?.date ?? getToday();
    return metrics.dailyTarget > 0
      ? `Starts ${formatLocalDate(start, "MMM d")} • ${metrics.dailyTarget} due`
      : `Starts ${formatLocalDate(start, "MMM d")}`;
  }
  if (metrics.status === "completed") {
    return metrics.dailyTarget > 0
      ? `${metrics.dailyCompleted} / ${metrics.dailyTarget} on final day`
      : "No habits due on final day";
  }
  if (metrics.dailyTarget === 0) {
    return "No habits due today";
  }
  return `${metrics.dailyCompleted} / ${metrics.dailyTarget} due today`;
};

export const getGoalStatusLabel = (status: GoalStatus): string => {
  if (status === "upcoming") return "Upcoming";
  if (status === "completed") return "Completed";
  return "Active";
};

export const formatGoalSummary = (startDate: string, days: number): string => {
  const safeDays = Math.max(1, Math.round(days));
  const endDate = addLocalDays(startDate, safeDays - 1);
  return `Active for ${safeDays} day${safeDays === 1 ? "" : "s"}: ${formatLocalDate(
    startDate,
    "MMM d, yyyy"
  )} → ${formatLocalDate(endDate, "MMM d, yyyy")}`;
};

export const GOAL_NAME_MAX_LENGTH = 60;

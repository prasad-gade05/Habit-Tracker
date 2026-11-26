import { describe, it, expect } from 'vitest';
import {
  Goal,
  getGoalDailyLabel,
  getGoalDateSpan,
  getGoalLinkedHabits,
  getGoalMetrics,
  getGoalStatus,
  getGoalStatusLabel,
  getGoalTimeLabel,
  getGoalTotalDays,
  formatGoalSummary,
} from '../utils/goalUtils';
import { Completion, Habit } from '../utils/dateUtils';

const makeHabit = (
  id: string,
  overrides: Partial<Habit> = {}
): Habit => ({
  id,
  name: `Habit ${id}`,
  createdAt: '2026-01-01',
  ...overrides,
});

const makeGoal = (overrides: Partial<Goal> = {}): Goal => ({
  id: 'g1',
  name: 'Test Goal',
  color: '#6366f1',
  startDate: '2026-11-26',
  endDate: '2027-01-09',
  habitIds: ['h1', 'h2'],
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
});

const done = (habitId: string, date: string): Completion => ({
  id: `${habitId}-${date}`,
  habitId,
  date,
});

describe('goalUtils - duration and status', () => {
  it('counts both start and end dates as goal days', () => {
    expect(getGoalTotalDays(makeGoal())).toBe(45);
    expect(
      getGoalTotalDays(
        makeGoal({ startDate: '2026-11-26', endDate: '2026-11-26' })
      )
    ).toBe(1);
    expect(
      getGoalTotalDays(
        makeGoal({ startDate: '2026-11-26', endDate: '2026-11-27' })
      )
    ).toBe(2);
  });

  it('derives status from the local today string', () => {
    const goal = makeGoal();
    expect(getGoalStatus(goal, '2026-11-25')).toBe('upcoming');
    expect(getGoalStatus(goal, '2026-11-26')).toBe('active');
    expect(getGoalStatus(goal, '2027-01-09')).toBe('active');
    expect(getGoalStatus(goal, '2027-01-10')).toBe('completed');
  });

  it('formats the inclusive duration summary', () => {
    expect(formatGoalSummary('2026-11-26', 45)).toBe(
      'Active for 45 days: Nov 26, 2026 → Jan 9, 2027'
    );
    expect(formatGoalSummary('2026-11-26', 1)).toBe(
      'Active for 1 day: Nov 26, 2026 → Nov 26, 2026'
    );
    expect(formatGoalSummary('2026-11-26', 0)).toBe(
      'Active for 1 day: Nov 26, 2026 → Nov 26, 2026'
    );
  });

  it('formats the date span with an end year only when needed', () => {
    expect(getGoalDateSpan(makeGoal())).toBe(
      'Nov 26 – Jan 9, 2027 • 45 days'
    );
    expect(
      getGoalDateSpan(
        makeGoal({ startDate: '2026-11-01', endDate: '2026-11-30' })
      )
    ).toBe('Nov 1 – Nov 30 • 30 days');
  });

  it('labels each status', () => {
    expect(getGoalStatusLabel('upcoming')).toBe('Upcoming');
    expect(getGoalStatusLabel('active')).toBe('Active');
    expect(getGoalStatusLabel('completed')).toBe('Completed');
  });
});

describe('goalUtils - linked habits', () => {
  it('keeps only existing, non-deleted linked habits', () => {
    const habits = [
      makeHabit('h1'),
      makeHabit('h2', { isDeleted: true }),
      makeHabit('h3'),
    ];
    const goal = makeGoal({ habitIds: ['h1', 'h2', 'h3', 'missing'] });

    expect(getGoalLinkedHabits(goal, habits).map((habit) => habit.id)).toEqual([
      'h1',
      'h3',
    ]);
  });
});

describe('goalUtils - active goal metrics', () => {
  const habits = [makeHabit('h1'), makeHabit('h2')];
  const completions = [
    done('h1', '2026-11-26'),
    done('h2', '2026-11-26'),
    done('h1', '2026-11-27'),
    done('h2', '2026-11-27'),
    done('h1', '2026-12-01'),
  ];

  const metrics = getGoalMetrics(makeGoal(), habits, completions, '2026-12-01');

  it('reports countdown values', () => {
    expect(metrics.status).toBe('active');
    expect(metrics.totalDays).toBe(45);
    expect(metrics.daysElapsed).toBe(6);
    expect(metrics.daysRemaining).toBe(40);
    expect(metrics.daysUntilStart).toBe(0);
  });

  it('reports daily progress for the reference date', () => {
    expect(metrics.dailyHabits.map((habit) => habit.id)).toEqual(['h1', 'h2']);
    expect(metrics.dailyTarget).toBe(2);
    expect(metrics.dailyCompleted).toBe(1);
    expect(metrics.dailyPercent).toBe(50);
  });

  it('reports overall and pace progress', () => {
    expect(metrics.completedActions).toBe(5);
    expect(metrics.totalTargetActions).toBe(90);
    expect(metrics.overallPercent).toBe(6);
    expect(metrics.expectedActionsToDate).toBe(12);
    expect(metrics.pacePercent).toBe(42);
  });

  it('builds one inclusive day cell per goal day', () => {
    expect(metrics.dayCells).toHaveLength(45);
    expect(metrics.dayCells[0].date).toBe('2026-11-26');
    expect(metrics.dayCells[44].date).toBe('2027-01-09');
    expect(
      metrics.dayCells.reduce((sum, cell) => sum + cell.completed, 0)
    ).toBe(5);
    expect(metrics.dayCells.every((cell) => cell.target === 2)).toBe(true);

    const todayCell = metrics.dayCells.find(
      (cell) => cell.date === '2026-12-01'
    );
    expect(todayCell).toMatchObject({
      completed: 1,
      target: 2,
      percent: 50,
      isToday: true,
      isFuture: false,
    });

    const futureCell = metrics.dayCells.find(
      (cell) => cell.date === '2026-12-02'
    );
    expect(futureCell?.isToday).toBe(false);
    expect(futureCell?.isFuture).toBe(true);
  });

  it('formats time and daily labels', () => {
    expect(getGoalTimeLabel(metrics)).toBe(
      'Day 6 of 45 • 40 days remaining'
    );
    expect(getGoalDailyLabel(metrics)).toBe('1 / 2 due today');
  });
});

describe('goalUtils - paused and deleted habits', () => {
  it('excludes paused habits from every denominator', () => {
    const habits = [
      makeHabit('h1'),
      makeHabit('h2', { isPaused: true, pausedUntil: '2026-12-31' }),
    ];
    const completions = [
      done('h1', '2026-11-26'),
      done('h1', '2026-11-27'),
      done('h1', '2026-12-01'),
      done('h2', '2026-11-26'),
    ];

    const metrics = getGoalMetrics(
      makeGoal(),
      habits,
      completions,
      '2026-12-01'
    );

    expect(metrics.linkedHabits).toHaveLength(2);
    expect(metrics.pausedHabits.map((habit) => habit.id)).toEqual(['h2']);
    expect(metrics.dailyHabits.map((habit) => habit.id)).toEqual(['h1']);
    expect(metrics.dailyTarget).toBe(1);
    expect(metrics.dailyCompleted).toBe(1);
    expect(metrics.dailyPercent).toBe(100);
    expect(metrics.completedActions).toBe(3);
    expect(metrics.totalTargetActions).toBe(45);
    expect(metrics.overallPercent).toBe(7);
    expect(metrics.expectedActionsToDate).toBe(6);
    expect(metrics.pacePercent).toBe(50);
    expect(metrics.dayCells.every((cell) => cell.target === 1)).toBe(true);
  });

  it('excludes deleted habits from links and denominators', () => {
    const habits = [
      makeHabit('h1'),
      makeHabit('h2', { isDeleted: true }),
    ];

    const metrics = getGoalMetrics(makeGoal(), habits, [], '2026-12-01');

    expect(metrics.linkedHabits.map((habit) => habit.id)).toEqual(['h1']);
    expect(metrics.totalTargetActions).toBe(45);
  });
});

describe('goalUtils - schedule-aware day cells', () => {
  it('only counts habits due on each calendar day', () => {
    const habit = makeHabit('h1', { daysOfWeek: [1] }); // Mondays only
    const metrics = getGoalMetrics(
      makeGoal({ habitIds: ['h1'] }),
      [habit],
      [done('h1', '2026-11-30')],
      '2026-12-01'
    );

    const mondayCell = metrics.dayCells.find(
      (cell) => cell.date === '2026-11-30'
    );
    const thursdayCell = metrics.dayCells.find(
      (cell) => cell.date === '2026-11-26'
    );

    expect(mondayCell).toMatchObject({
      completed: 1,
      target: 1,
      percent: 100,
    });
    expect(thursdayCell).toMatchObject({
      completed: 0,
      target: 0,
      percent: 0,
    });

    expect(metrics.dailyTarget).toBe(0);
    expect(metrics.dailyCompleted).toBe(0);
    expect(metrics.dailyPercent).toBe(0);
    expect(metrics.completedActions).toBe(1);
    expect(metrics.totalTargetActions).toBe(45);
    expect(metrics.overallPercent).toBe(2);
    expect(metrics.expectedActionsToDate).toBe(6);
    expect(metrics.pacePercent).toBe(17);
    expect(getGoalDailyLabel(metrics)).toBe('No habits due today');
  });

  it('uses the goal end date for a completed goal daily snapshot', () => {
    const habit = makeHabit('h1', { daysOfWeek: [1] });
    const completions = [
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
      '2027-01-04',
    ].map((date) => done('h1', date));

    const metrics = getGoalMetrics(
      makeGoal({ habitIds: ['h1'] }),
      [habit],
      completions,
      '2027-01-15'
    );

    expect(metrics.status).toBe('completed');
    expect(metrics.completedActions).toBe(6);
    expect(metrics.totalTargetActions).toBe(45);
    expect(metrics.overallPercent).toBe(13);
    expect(metrics.dailyTarget).toBe(0);
    expect(getGoalDailyLabel(metrics)).toBe('No habits due on final day');
  });
});

describe('goalUtils - upcoming goal metrics', () => {
  it('uses the start date for daily values and counts no overall progress', () => {
    const habits = [makeHabit('h1'), makeHabit('h2')];
    const completions = [done('h1', '2026-11-26')];

    const metrics = getGoalMetrics(
      makeGoal(),
      habits,
      completions,
      '2026-11-20'
    );

    expect(metrics.status).toBe('upcoming');
    expect(metrics.daysElapsed).toBe(0);
    expect(metrics.daysRemaining).toBe(45);
    expect(metrics.daysUntilStart).toBe(6);
    expect(metrics.dailyTarget).toBe(2);
    expect(metrics.dailyCompleted).toBe(1);
    expect(metrics.dailyPercent).toBe(50);
    expect(metrics.completedActions).toBe(0);
    expect(metrics.overallPercent).toBe(0);
    expect(metrics.expectedActionsToDate).toBe(0);
    expect(metrics.pacePercent).toBe(0);
    expect(metrics.dayCells.every((cell) => cell.isFuture)).toBe(true);
    expect(metrics.dayCells.some((cell) => cell.isToday)).toBe(false);
    expect(getGoalTimeLabel(metrics)).toBe('Starts in 6d • 45 days total');
    expect(getGoalDailyLabel(metrics)).toBe('Starts Nov 26 • 2 due');
  });
});

describe('goalUtils - completed goal metrics', () => {
  it('counts all elapsed days and uses the final day snapshot', () => {
    const habits = [makeHabit('h1'), makeHabit('h2')];
    const completions = [
      done('h1', '2027-01-09'),
      done('h1', '2027-01-08'),
      done('h2', '2027-01-08'),
    ];

    const metrics = getGoalMetrics(
      makeGoal(),
      habits,
      completions,
      '2027-01-15'
    );

    expect(metrics.status).toBe('completed');
    expect(metrics.daysElapsed).toBe(45);
    expect(metrics.daysRemaining).toBe(0);
    expect(metrics.daysUntilStart).toBe(0);
    expect(metrics.dailyTarget).toBe(2);
    expect(metrics.dailyCompleted).toBe(1);
    expect(metrics.dailyPercent).toBe(50);
    expect(metrics.completedActions).toBe(3);
    expect(metrics.totalTargetActions).toBe(90);
    expect(metrics.overallPercent).toBe(3);
    expect(metrics.expectedActionsToDate).toBe(90);
    expect(metrics.pacePercent).toBe(3);
    expect(metrics.dayCells.every((cell) => !cell.isFuture)).toBe(true);
    expect(metrics.dayCells.every((cell) => !cell.isToday)).toBe(true);
    expect(getGoalTimeLabel(metrics)).toBe('Completed • 0 days remaining');
    expect(getGoalDailyLabel(metrics)).toBe('1 / 2 on final day');
  });

  it('handles a goal with no linked habits', () => {
    const metrics = getGoalMetrics(
      makeGoal({ habitIds: [] }),
      [],
      [],
      '2026-12-01'
    );

    expect(metrics.totalTargetActions).toBe(0);
    expect(metrics.overallPercent).toBe(0);
    expect(metrics.expectedActionsToDate).toBe(0);
    expect(metrics.pacePercent).toBe(0);
    expect(metrics.dailyTarget).toBe(0);
    expect(getGoalDailyLabel(metrics)).toBe('No habits due today');
  });
});

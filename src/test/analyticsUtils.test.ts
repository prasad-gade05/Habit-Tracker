import { describe, it, expect } from 'vitest';
import {
  DayStats,
  getActiveHabits,
  getDailyStats,
  getDayStats,
  getHabitDots,
  getHabitPairings,
  getPairingLabel,
  getWeeklyRhythm,
  summarizeDailyStats,
} from '../utils/analyticsUtils';
import { Completion, Habit, addLocalDays } from '../utils/dateUtils';

const makeHabit = (
  id: string,
  overrides: Partial<Habit> = {}
): Habit => ({
  id,
  name: `Habit ${id}`,
  createdAt: '2026-01-01',
  ...overrides,
});

const done = (habitId: string, date: string): Completion => ({
  id: `${habitId}-${date}`,
  habitId,
  date,
});

describe('analyticsUtils - getActiveHabits', () => {
  it('removes deleted habits', () => {
    const habits = [
      makeHabit('h1'),
      makeHabit('h2', { isDeleted: true }),
      makeHabit('h3'),
    ];
    expect(getActiveHabits(habits).map((habit) => habit.id)).toEqual([
      'h1',
      'h3',
    ]);
  });
});

describe('analyticsUtils - getDayStats', () => {
  it('returns a zero-data day when no habits are scheduled', () => {
    expect(getDayStats([], [], '2026-11-26')).toEqual({
      date: '2026-11-26',
      active: 0,
      completed: 0,
      percent: 0,
      hasData: false,
    });
  });

  it('computes completed actions over active habits', () => {
    const habits = [makeHabit('h1'), makeHabit('h2')];
    const completions = [done('h1', '2026-11-26')];

    expect(getDayStats(habits, completions, '2026-11-26')).toEqual({
      date: '2026-11-26',
      active: 2,
      completed: 1,
      percent: 50,
      hasData: true,
    });
  });

  it('ignores deleted habits and habits created after the date', () => {
    const habits = [
      makeHabit('h1', { isDeleted: true }),
      makeHabit('h2'),
      makeHabit('h3', { createdAt: '2026-11-27' }),
    ];

    expect(getDayStats(habits, [], '2026-11-26')).toMatchObject({
      active: 1,
      hasData: true,
    });
  });

  it('only counts habits scheduled on that weekday', () => {
    const habits = [
      makeHabit('thursday', { daysOfWeek: [4] }),
      makeHabit('monday', { daysOfWeek: [1] }),
    ];
    const completions = [done('monday', '2026-11-26')];

    expect(getDayStats(habits, completions, '2026-11-26')).toEqual({
      date: '2026-11-26',
      active: 1,
      completed: 0,
      percent: 0,
      hasData: true,
    });
  });

  it('can restrict stats to a single habit', () => {
    const habits = [makeHabit('h1'), makeHabit('h2')];
    const completions = [done('h2', '2026-11-26')];

    expect(getDayStats(habits, completions, '2026-11-26', 'h2')).toMatchObject({
      active: 1,
      completed: 1,
      percent: 100,
    });
  });
});

describe('analyticsUtils - getDailyStats', () => {
  it('returns an inclusive, ascending range', () => {
    const days = getDailyStats([], [], '2026-11-26', '2026-12-01');

    expect(days).toHaveLength(6);
    expect(days[0].date).toBe('2026-11-26');
    expect(days[5].date).toBe('2026-12-01');
  });

  it('returns an empty array for a reversed range', () => {
    expect(getDailyStats([], [], '2026-12-01', '2026-11-26')).toEqual([]);
  });
});

describe('analyticsUtils - summarizeDailyStats', () => {
  const days: DayStats[] = [
    {
      date: '2026-11-24',
      active: 0,
      completed: 0,
      percent: 0,
      hasData: false,
    },
    {
      date: '2026-11-25',
      active: 2,
      completed: 1,
      percent: 50,
      hasData: true,
    },
    {
      date: '2026-11-26',
      active: 2,
      completed: 2,
      percent: 100,
      hasData: true,
    },
  ];

  it('averages only tracked days and finds the best day', () => {
    const summary = summarizeDailyStats(days);

    expect(summary.activeDays).toBe(2);
    expect(summary.totalCompleted).toBe(3);
    expect(summary.averagePercent).toBe(75);
    expect(summary.bestDay?.date).toBe('2026-11-26');
  });

  it('handles a range with no tracked days', () => {
    const summary = summarizeDailyStats([]);

    expect(summary.activeDays).toBe(0);
    expect(summary.totalCompleted).toBe(0);
    expect(summary.averagePercent).toBe(0);
    expect(summary.bestDay).toBeNull();
  });
});

describe('analyticsUtils - getWeeklyRhythm', () => {
  it('returns seven ordered days with guarded insights when there is no data', () => {
    const rhythm = getWeeklyRhythm([], [], 14, '2026-11-26');

    expect(rhythm.days.map((day) => day.shortLabel)).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(rhythm.days.every((day) => !day.hasData)).toBe(true);
    expect(rhythm.days.every((day) => day.percent === 0)).toBe(true);
    expect(rhythm.bestDay).toBeNull();
    expect(rhythm.quietestDay).toBeNull();
    expect(rhythm.weekendAverage).toBeNull();
    expect(rhythm.weekdayAverage).toBeNull();
    expect(rhythm.trackedDays).toBe(0);
  });

  it('averages completed days by weekday', () => {
    const habit = makeHabit('h1');
    const completions = Array.from({ length: 14 }, (_, index) =>
      done('h1', addLocalDays('2026-11-26', -index))
    );

    const rhythm = getWeeklyRhythm(
      [habit],
      completions,
      14,
      '2026-11-26'
    );

    expect(rhythm.trackedDays).toBe(7);
    expect(rhythm.days.every((day) => day.hasData)).toBe(true);
    expect(rhythm.days.every((day) => day.percent === 100)).toBe(true);
    expect(rhythm.bestDay?.shortLabel).toBe('Mon');
    expect(rhythm.quietestDay?.shortLabel).toBe('Mon');
    expect(rhythm.weekendAverage).toBe(100);
    expect(rhythm.weekdayAverage).toBe(100);
  });

  it('skips days with no scheduled habits', () => {
    const habit = makeHabit('h1', { daysOfWeek: [1] }); // Mondays only
    const completions = [
      done('h1', '2026-11-16'),
      done('h1', '2026-11-23'),
    ];

    const rhythm = getWeeklyRhythm(
      [habit],
      completions,
      14,
      '2026-11-26'
    );

    expect(rhythm.trackedDays).toBe(1);
    expect(rhythm.days.filter((day) => day.hasData)).toHaveLength(1);
    expect(rhythm.days.find((day) => day.day === 1)).toMatchObject({
      trackedDays: 2,
      percent: 100,
      hasData: true,
    });
    expect(rhythm.weekendAverage).toBeNull();
    expect(rhythm.weekdayAverage).toBe(100);
    expect(rhythm.bestDay?.shortLabel).toBe('Mon');
    expect(rhythm.quietestDay?.shortLabel).toBe('Mon');
  });

  it('keeps zero-completion weekdays visible without inventing insights', () => {
    const rhythm = getWeeklyRhythm(
      [makeHabit('h1')],
      [],
      14,
      '2026-11-26'
    );

    expect(rhythm.trackedDays).toBe(7);
    expect(rhythm.days.every((day) => day.hasData)).toBe(true);
    expect(rhythm.days.every((day) => day.percent === 0)).toBe(true);
    expect(rhythm.bestDay?.shortLabel).toBe('Mon');
    expect(rhythm.weekendAverage).toBe(0);
    expect(rhythm.weekdayAverage).toBe(0);
  });
});

describe('analyticsUtils - getHabitDots', () => {
  it('marks scheduled and completed days in the trailing window', () => {
    const habit = makeHabit('h1');
    const dots = getHabitDots(
      habit,
      [done('h1', '2026-11-25')],
      7,
      '2026-11-26'
    );

    expect(dots.map((dot) => dot.date)).toEqual([
      '2026-11-20',
      '2026-11-21',
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
    ]);
    expect(dots.every((dot) => dot.scheduled)).toBe(true);
    expect(dots.filter((dot) => dot.completed).map((dot) => dot.date)).toEqual([
      '2026-11-25',
    ]);
  });

  it('does not complete a dot on a non-scheduled day', () => {
    const habit = makeHabit('h1', { daysOfWeek: [4] }); // Thursdays only
    const dots = getHabitDots(
      habit,
      [done('h1', '2026-11-25'), done('h1', '2026-11-26')],
      7,
      '2026-11-26'
    );

    expect(dots.filter((dot) => dot.scheduled).map((dot) => dot.date)).toEqual([
      '2026-11-26',
    ]);
    expect(dots.find((dot) => dot.date === '2026-11-25')?.completed).toBe(
      false
    );
    expect(dots.find((dot) => dot.date === '2026-11-26')?.completed).toBe(true);
  });

  it('respects the habit creation date', () => {
    const habit = makeHabit('h1', { createdAt: '2026-11-24' });
    const dots = getHabitDots(habit, [], 7, '2026-11-26');

    expect(dots.filter((dot) => dot.scheduled).map((dot) => dot.date)).toEqual([
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
    ]);
  });
});

describe('analyticsUtils - getHabitPairings', () => {
  it('returns no pairings with fewer than two active habits', () => {
    expect(getHabitPairings([makeHabit('h1')], [], 10, '2026-11-26')).toEqual(
      []
    );
  });

  it('computes shared and together days', () => {
    const habits = [makeHabit('h1'), makeHabit('h2')];
    const sharedDates = [
      '2026-11-17',
      '2026-11-18',
      '2026-11-19',
      '2026-11-20',
      '2026-11-21',
    ];
    const completions = [
      ...sharedDates.flatMap((date) => [done('h1', date), done('h2', date)]),
      done('h1', '2026-11-22'),
      done('h1', '2026-11-23'),
    ];

    const pairings = getHabitPairings(habits, completions, 10, '2026-11-26');

    expect(pairings).toHaveLength(1);
    expect(pairings[0]).toMatchObject({
      sharedDays: 10,
      togetherDays: 5,
      rate: 50,
    });
    expect(pairings[0].habitA.id).toBe('h1');
    expect(pairings[0].habitB.id).toBe('h2');
  });

  it('requires at least seven shared scheduled days', () => {
    const habits = [makeHabit('h1'), makeHabit('h2')];
    const completions = [
      done('h1', '2026-11-25'),
      done('h2', '2026-11-25'),
    ];

    expect(getHabitPairings(habits, completions, 5, '2026-11-26')).toEqual([]);
  });

  it('ignores deleted habits', () => {
    const habits = [
      makeHabit('h1'),
      makeHabit('h2'),
      makeHabit('h3', { isDeleted: true }),
    ];
    const completions: Completion[] = [];
    for (let index = 0; index < 7; index++) {
      const date = addLocalDays('2026-11-26', -index);
      completions.push(done('h1', date), done('h2', date), done('h3', date));
    }

    const pairings = getHabitPairings(habits, completions, 10, '2026-11-26');

    expect(pairings).toHaveLength(1);
    expect(pairings[0].habitA.id).toBe('h1');
    expect(pairings[0].habitB.id).toBe('h2');
  });

  it('sorts by rate and respects the limit', () => {
    const habits = [makeHabit('h1'), makeHabit('h2'), makeHabit('h3')];
    const completions: Completion[] = [];

    // h1 + h2 together for 8 days, h1 + h3 for 4 days, h2 + h3 for 2 days.
    for (let index = 0; index < 10; index++) {
      const date = addLocalDays('2026-11-26', -index);
      completions.push(done('h1', date));
      if (index < 4 || index >= 6) completions.push(done('h2', date));
      if (index >= 2 && index < 6) completions.push(done('h3', date));
    }

    const pairings = getHabitPairings(habits, completions, 10, '2026-11-26', 2);

    expect(pairings.map((pairing) => pairing.rate)).toEqual([80, 40]);
    expect(pairings[0].habitA.id).toBe('h1');
    expect(pairings[0].habitB.id).toBe('h2');
    expect(pairings[1].habitA.id).toBe('h1');
    expect(pairings[1].habitB.id).toBe('h3');
  });
});

describe('analyticsUtils - getPairingLabel', () => {
  it('labels pairing rates at the boundaries', () => {
    expect(getPairingLabel(70)).toBe('Often together');
    expect(getPairingLabel(69)).toBe('Sometimes together');
    expect(getPairingLabel(40)).toBe('Sometimes together');
    expect(getPairingLabel(39)).toBe('Rarely together');
    expect(getPairingLabel(0)).toBe('Rarely together');
  });
});

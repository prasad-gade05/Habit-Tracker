import { describe, it, expect } from 'vitest';
import {
  backupSchema,
  completionBackupSchema,
  goalBackupSchema,
  habitBackupSchema,
  localDateSchema,
} from '../lib/backupSchema';

describe('backupSchema - localDateSchema', () => {
  it('accepts real calendar dates', () => {
    expect(localDateSchema.safeParse('2026-11-26').success).toBe(true);
    expect(localDateSchema.safeParse('2024-02-29').success).toBe(true);
    expect(localDateSchema.safeParse('2027-01-09').success).toBe(true);
  });

  it('rejects impossible or malformed dates', () => {
    expect(localDateSchema.safeParse('2026-02-30').success).toBe(false);
    expect(localDateSchema.safeParse('2025-02-29').success).toBe(false);
    expect(localDateSchema.safeParse('2026-13-01').success).toBe(false);
    expect(localDateSchema.safeParse('2026-1-01').success).toBe(false);
    expect(localDateSchema.safeParse('2026-11-26T00:00:00Z').success).toBe(
      false
    );
  });
});

describe('backupSchema - valid backups', () => {
  it('accepts a current backup with goals', () => {
    const result = backupSchema.safeParse({
      version: 2,
      habits: [
        {
          id: 'h1',
          name: 'Read',
          createdAt: '2026-01-01T00:00:00.000Z',
          daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
        },
      ],
      completions: [{ habitId: 'h1', date: '2026-11-26' }],
      goals: [
        {
          name: 'Finish a book',
          startDate: '2026-11-26',
          endDate: '2027-01-09',
          habitIds: ['h1'],
        },
      ],
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.goals[0].habitIds).toEqual(['h1']);
    expect(result.data.completions).toHaveLength(1);
  });

  it('fills goals and completions for legacy backups', () => {
    const result = backupSchema.safeParse({
      habits: [{ name: 'Read' }],
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.completions).toEqual([]);
    expect(result.data.goals).toEqual([]);
  });

  it('defaults a goal habit list to empty', () => {
    const result = goalBackupSchema.safeParse({
      name: 'Finish a book',
      startDate: '2026-11-26',
      endDate: '2026-11-26',
    });

    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data.habitIds).toEqual([]);
  });

  it('allows unknown fields for forward compatibility', () => {
    expect(
      habitBackupSchema.safeParse({ name: 'Read', futureField: true }).success
    ).toBe(true);
    expect(
      completionBackupSchema.safeParse({
        habitId: 'h1',
        date: '2026-11-26',
        futureField: true,
      }).success
    ).toBe(true);
  });
});

describe('backupSchema - invalid backups', () => {
  it('requires a habits array', () => {
    expect(backupSchema.safeParse({ goals: [] }).success).toBe(false);
  });

  it('rejects a habit without a name', () => {
    expect(habitBackupSchema.safeParse({ name: '' }).success).toBe(false);
    expect(habitBackupSchema.safeParse({}).success).toBe(false);
  });

  it('rejects weekday values outside 0-6', () => {
    expect(
      habitBackupSchema.safeParse({ name: 'Read', daysOfWeek: [0, 7] }).success
    ).toBe(false);
    expect(
      habitBackupSchema.safeParse({ name: 'Read', daysOfWeek: [-1, 2] }).success
    ).toBe(false);
    expect(
      habitBackupSchema.safeParse({ name: 'Read', daysOfWeek: [1.5] }).success
    ).toBe(false);
  });

  it('rejects a completion with an invalid date', () => {
    expect(
      completionBackupSchema.safeParse({
        habitId: 'h1',
        date: '2026-02-30',
      }).success
    ).toBe(false);
    expect(
      completionBackupSchema.safeParse({ habitId: '', date: '2026-11-26' })
        .success
    ).toBe(false);
  });

  it('rejects a goal that ends before it starts', () => {
    const result = goalBackupSchema.safeParse({
      name: 'Backwards goal',
      startDate: '2026-11-26',
      endDate: '2026-11-25',
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.some((issue) => issue.path.includes('endDate'))).toBe(
      true
    );
  });

  it('rejects a blank or overlong goal name', () => {
    expect(
      goalBackupSchema.safeParse({
        name: '   ',
        startDate: '2026-11-26',
        endDate: '2026-11-26',
      }).success
    ).toBe(false);
    expect(
      goalBackupSchema.safeParse({
        name: 'a'.repeat(61),
        startDate: '2026-11-26',
        endDate: '2026-11-26',
      }).success
    ).toBe(false);
  });

  it('rejects non-array goals', () => {
    expect(
      backupSchema.safeParse({ habits: [], goals: { name: 'Goal' } }).success
    ).toBe(false);
  });
});

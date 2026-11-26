import Dexie, { type EntityTable } from "dexie";
import { Completion, Habit } from "../utils/dateUtils";
import { Goal } from "../utils/goalUtils";
import { backupSchema } from "./backupSchema";

interface HabitRecord extends Habit {
  id: string;
  description?: string;
  daysOfWeek?: number[];
  isTemporary?: boolean;
  durationDays?: number;
  endDate?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  isPaused?: boolean;
  pausedUntil?: string;
}

interface CompletionRecord extends Completion {
  id: string;
}

type GoalRecord = Goal;

export interface ExportPayload {
  version: number;
  exportedAt: string;
  habits: HabitRecord[];
  completions: CompletionRecord[];
  goals: GoalRecord[];
}

export interface ImportSummary {
  habits: number;
  completions: number;
  goals: number;
}

class HabitTrackerDB extends Dexie {
  habits: EntityTable<HabitRecord, "id">;
  completions: EntityTable<CompletionRecord, "id">;
  goals: EntityTable<GoalRecord, "id">;

  constructor() {
    super("HabitTrackerDB");

    this.on("versionchange", (event) => {
      console.log("Database version change detected", event);
    });

    // v5 adds goals while preserving all v4 habits/completions.
    this.version(5).stores({
      habits:
        "id, name, description, color, createdAt, daysOfWeek, isTemporary, durationDays, endDate, isDeleted, deletedAt, isPaused, pausedUntil",
      completions: "id, habitId, date, [habitId+date]",
      goals: "id, name, startDate, endDate, createdAt, updatedAt",
    });

    this.habits = this.table("habits") as EntityTable<HabitRecord, "id">;
    this.completions = this.table("completions") as EntityTable<
      CompletionRecord,
      "id"
    >;
    this.goals = this.table("goals") as EntityTable<GoalRecord, "id">;
  }

  async addHabit(
    name: string,
    description?: string,
    color?: string,
    daysOfWeek?: number[],
    isTemporary?: boolean,
    durationDays?: number,
    endDate?: string,
    isPaused?: boolean,
    pausedUntil?: string
  ): Promise<string> {
    const id = crypto.randomUUID();
    await this.habits.add({
      id,
      name,
      description,
      color,
      daysOfWeek:
        daysOfWeek && daysOfWeek.length > 0 ? daysOfWeek : undefined,
      createdAt: new Date().toISOString(),
      isTemporary,
      durationDays,
      endDate,
      isDeleted: false,
      isPaused,
      pausedUntil,
    });
    return id;
  }

  async getAllHabits(): Promise<HabitRecord[]> {
    return await this.habits.toArray();
  }

  async getAllActiveHabits(): Promise<HabitRecord[]> {
    return await this.habits.filter((habit) => !habit.isDeleted).toArray();
  }

  async getAllDeletedHabits(): Promise<HabitRecord[]> {
    return await this.habits.filter((habit) => Boolean(habit.isDeleted)).toArray();
  }

  async updateHabit(
    id: string,
    name: string,
    description?: string,
    color?: string,
    daysOfWeek?: number[],
    isTemporary?: boolean,
    durationDays?: number,
    endDate?: string,
    isPaused?: boolean,
    pausedUntil?: string
  ): Promise<void> {
    await this.habits.update(id, {
      name,
      description,
      color,
      daysOfWeek:
        daysOfWeek && daysOfWeek.length > 0 ? daysOfWeek : undefined,
      isTemporary,
      durationDays,
      endDate,
      isPaused,
      pausedUntil,
    });
  }

  async softDeleteHabit(id: string): Promise<void> {
    await this.habits.update(id, {
      isDeleted: true,
      deletedAt: new Date().toISOString(),
    });
  }

  async restoreHabit(id: string): Promise<void> {
    await this.habits.update(id, {
      isDeleted: false,
      deletedAt: undefined,
    });
  }

  async deleteHabitPermanently(id: string): Promise<void> {
    await this.transaction(
      "rw",
      this.habits,
      this.completions,
      this.goals,
      async () => {
        await this.habits.delete(id);
        await this.completions.where("habitId").equals(id).delete();

        const goals = await this.goals.toArray();
        for (const goal of goals) {
          if (goal.habitIds.includes(id)) {
            await this.goals.update(goal.id, {
              habitIds: goal.habitIds.filter((habitId) => habitId !== id),
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }
    );
  }

  async pauseHabit(id: string, pausedUntil: string): Promise<void> {
    await this.habits.update(id, {
      isPaused: true,
      pausedUntil,
    });
  }

  async unpauseHabit(id: string): Promise<void> {
    await this.habits.update(id, {
      isPaused: false,
      pausedUntil: undefined,
    });
  }

  async addCompletion(habitId: string, date: string): Promise<string> {
    const existing = await this.completions.where({ habitId, date }).first();
    if (existing) {
      return existing.id;
    }

    const id = crypto.randomUUID();
    await this.completions.add({ id, habitId, date });
    return id;
  }

  async getAllCompletions(): Promise<CompletionRecord[]> {
    return await this.completions.toArray();
  }

  async getCompletionsForDate(date: string): Promise<CompletionRecord[]> {
    return await this.completions.where("date").equals(date).toArray();
  }

  async getCompletionsForHabit(habitId: string): Promise<CompletionRecord[]> {
    return await this.completions.where("habitId").equals(habitId).toArray();
  }

  async deleteCompletion(habitId: string, date: string): Promise<void> {
    await this.completions.where({ habitId, date }).delete();
  }

  async getAllGoals(): Promise<GoalRecord[]> {
    return await this.goals.toArray();
  }

  async addGoal(
    input: Omit<Goal, "id" | "createdAt" | "updatedAt">
  ): Promise<GoalRecord> {
    const now = new Date().toISOString();
    const goal: GoalRecord = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    await this.goals.add(goal);
    return goal;
  }

  async updateGoal(
    id: string,
    patch: Partial<Omit<Goal, "id" | "createdAt">>
  ): Promise<GoalRecord> {
    const existing = await this.goals.get(id);
    if (!existing) {
      throw new Error("Goal not found");
    }
    const updated: GoalRecord = {
      ...existing,
      ...patch,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.goals.put(updated);
    return updated;
  }

  async deleteGoal(id: string): Promise<void> {
    await this.goals.delete(id);
  }

  async deleteAllData(): Promise<void> {
    await this.transaction(
      "rw",
      this.habits,
      this.completions,
      this.goals,
      async () => {
        await this.habits.clear();
        await this.completions.clear();
        await this.goals.clear();
      }
    );
  }

  async exportData(): Promise<ExportPayload> {
    const [habits, completions, goals] = await Promise.all([
      this.getAllHabits(),
      this.getAllCompletions(),
      this.getAllGoals(),
    ]);
    return {
      version: 2,
      exportedAt: new Date().toISOString(),
      habits,
      completions,
      goals,
    };
  }

  async importData(data: unknown): Promise<ImportSummary> {
    const parsed = backupSchema.safeParse(data);
    if (!parsed.success) {
      const details = parsed.error.issues
        .slice(0, 3)
        .map((issue) => `${issue.path.join(".") || "backup"}: ${issue.message}`)
        .join("; ");
      throw new Error(`Invalid backup file. ${details}`);
    }

    const now = new Date().toISOString();
    const habitIds = new Set<string>();
    const habits: HabitRecord[] = parsed.data.habits.map((habit) => {
      const id = habit.id || crypto.randomUUID();
      habitIds.add(id);
      return {
        ...habit,
        id,
        name: habit.name.trim(),
        createdAt: habit.createdAt || now,
        isDeleted: habit.isDeleted ?? false,
      };
    });

    const seenCompletions = new Set<string>();
    const completions: CompletionRecord[] = [];
    for (const completion of parsed.data.completions) {
      const habitId = completion.habitId;
      const date = completion.date;
      if (!habitId || !date) continue;
      if (!habitIds.has(habitId)) continue;
      const key = `${habitId}|${date}`;
      if (seenCompletions.has(key)) continue;
      seenCompletions.add(key);
      completions.push({
        id: completion.id || crypto.randomUUID(),
        habitId,
        date,
      });
    }

    const goals: GoalRecord[] = [];
    for (const goal of parsed.data.goals) {
      const startDate = goal.startDate;
      const endDate = goal.endDate;
      if (!startDate || !endDate) continue;
      const linkedIds = goal.habitIds ?? [];
      goals.push({
        id: goal.id || crypto.randomUUID(),
        name: goal.name.trim().slice(0, 60),
        color: goal.color || "#3B82F6",
        startDate,
        endDate,
        habitIds: [
          ...new Set(linkedIds.filter((habitId) => habitIds.has(habitId))),
        ],
        createdAt: goal.createdAt || now,
        updatedAt: goal.updatedAt || now,
      });
    }

    await this.transaction(
      "rw",
      this.habits,
      this.completions,
      this.goals,
      async () => {
        await this.habits.clear();
        await this.completions.clear();
        await this.goals.clear();
        if (habits.length > 0) await this.habits.bulkAdd(habits);
        if (completions.length > 0) await this.completions.bulkAdd(completions);
        if (goals.length > 0) await this.goals.bulkAdd(goals);
      }
    );

    return {
      habits: habits.length,
      completions: completions.length,
      goals: goals.length,
    };
  }

  async resetDatabase(): Promise<void> {
    await this.deleteAllData();
  }
}

export const db = new HabitTrackerDB();

export const resetDatabase = async (): Promise<void> => {
  await db.resetDatabase();
};

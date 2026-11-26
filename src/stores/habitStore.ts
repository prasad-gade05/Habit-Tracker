import { create } from "zustand";
import { db } from "../lib/db";
import {
  Habit,
  Completion,
  getToday,
  isHabitActiveOnDateString,
} from "../utils/dateUtils";
import { Goal } from "../utils/goalUtils";

interface HabitStore {
  habits: Habit[];
  completions: Completion[];
  goals: Goal[];
  loading: boolean;
  error: string | null;

  // Actions
  fetchAllData: () => Promise<void>;
  addHabit: (
    name: string,
    description?: string,
    color?: string,
    daysOfWeek?: number[],
    isTemporary?: boolean,
    durationDays?: number,
    endDate?: string,
    isPaused?: boolean,
    pausedUntil?: string
  ) => Promise<void>;
  updateHabit: (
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
  ) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  softDeleteHabit: (id: string) => Promise<void>;
  restoreHabit: (id: string) => Promise<void>;
  deleteHabitPermanently: (id: string) => Promise<void>;
  pauseHabit: (id: string, pausedUntil: string) => Promise<void>;
  unpauseHabit: (id: string) => Promise<void>;
  toggleCompletion: (habitId: string, date?: string) => Promise<void>;
  addGoal: (
    input: Omit<Goal, "id" | "createdAt" | "updatedAt">
  ) => Promise<boolean>;
  updateGoal: (
    id: string,
    patch: Partial<Omit<Goal, "id" | "createdAt">>
  ) => Promise<boolean>;
  deleteGoal: (id: string) => Promise<boolean>;
  getCompletionsForDate: (date: string) => Completion[];
  isHabitCompletedOnDate: (habitId: string, date: string) => boolean;
  getActiveHabitsCount: (date?: string) => number;
  getCompletedTodayCount: (date?: string) => number;
  getCompletionRate: (date?: string) => number;
  getPerfectDaysCount: () => number;
  getHabitsForDay: (dayOfWeek: number) => Habit[];
  getTotalHabitsCount: () => number;
  getInactiveHabitsCount: (date?: string) => number;
  getDeletedHabits: () => Habit[];
}

export const useHabitStore = create<HabitStore>((set, get) => ({
  habits: [],
  completions: [],
  goals: [],
  loading: false,
  error: null,

  fetchAllData: async () => {
    set({ loading: true, error: null });
    try {
      const [habits, completions, goals] = await Promise.all([
        db.getAllHabits(),
        db.getAllCompletions(),
        db.getAllGoals(),
      ]);
      set({ habits, completions, goals, loading: false });
    } catch (error) {
      console.error("Error fetching data:", error);
      set({ error: (error as Error).message, loading: false });
    }
  },

  addHabit: async (
    name,
    description,
    color,
    daysOfWeek,
    isTemporary,
    durationDays,
    endDate,
    isPaused,
    pausedUntil
  ) => {
    try {
      const id = await db.addHabit(
        name,
        description,
        color,
        daysOfWeek,
        isTemporary,
        durationDays,
        endDate,
        isPaused,
        pausedUntil
      );
      const newHabit: Habit = {
        id,
        name,
        description,
        color,
        daysOfWeek,
        createdAt: new Date().toISOString(),
        isTemporary,
        durationDays,
        endDate,
        isDeleted: false,
        isPaused,
        pausedUntil,
      };
      set((state) => ({ habits: [...state.habits, newHabit], error: null }));
    } catch (error) {
      console.error("Error adding habit:", error);
      set({ error: (error as Error).message });
      if ((error as Error).message.includes("UpgradeError")) {
        try {
          set({ habits: [], completions: [], goals: [] });
          await get().fetchAllData();
        } catch (retryError) {
          console.error("Error reinitializing database:", retryError);
        }
      }
    }
  },

  updateHabit: async (
    id,
    name,
    description,
    color,
    daysOfWeek,
    isTemporary,
    durationDays,
    endDate,
    isPaused,
    pausedUntil
  ) => {
    try {
      await db.updateHabit(
        id,
        name,
        description,
        color,
        daysOfWeek,
        isTemporary,
        durationDays,
        endDate,
        isPaused,
        pausedUntil
      );
      set((state) => ({
        habits: state.habits.map((habit) =>
          habit.id === id
            ? {
                ...habit,
                name,
                description,
                color,
                daysOfWeek,
                isTemporary,
                durationDays,
                endDate,
                isPaused,
                pausedUntil,
              }
            : habit
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error updating habit:", error);
      set({ error: (error as Error).message });
    }
  },

  deleteHabit: async (id) => {
    try {
      await db.softDeleteHabit(id);
      set((state) => ({
        habits: state.habits.map((habit) =>
          habit.id === id
            ? {
                ...habit,
                isDeleted: true,
                deletedAt: new Date().toISOString(),
              }
            : habit
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error deleting habit:", error);
      set({ error: (error as Error).message });
    }
  },

  softDeleteHabit: async (id) => {
    try {
      await db.softDeleteHabit(id);
      set((state) => ({
        habits: state.habits.map((habit) =>
          habit.id === id
            ? {
                ...habit,
                isDeleted: true,
                deletedAt: new Date().toISOString(),
              }
            : habit
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error soft deleting habit:", error);
      set({ error: (error as Error).message });
    }
  },

  restoreHabit: async (id) => {
    try {
      await db.restoreHabit(id);
      set((state) => ({
        habits: state.habits.map((habit) =>
          habit.id === id
            ? { ...habit, isDeleted: false, deletedAt: undefined }
            : habit
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error restoring habit:", error);
      set({ error: (error as Error).message });
    }
  },

  deleteHabitPermanently: async (id) => {
    try {
      await db.deleteHabitPermanently(id);
      set((state) => ({
        habits: state.habits.filter((habit) => habit.id !== id),
        completions: state.completions.filter(
          (completion) => completion.habitId !== id
        ),
        goals: state.goals.map((goal) =>
          goal.habitIds.includes(id)
            ? {
                ...goal,
                habitIds: goal.habitIds.filter((habitId) => habitId !== id),
                updatedAt: new Date().toISOString(),
              }
            : goal
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error permanently deleting habit:", error);
      set({ error: (error as Error).message });
    }
  },

  pauseHabit: async (id, pausedUntil) => {
    try {
      await db.pauseHabit(id, pausedUntil);
      set((state) => ({
        habits: state.habits.map((habit) =>
          habit.id === id ? { ...habit, isPaused: true, pausedUntil } : habit
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error pausing habit:", error);
      set({ error: (error as Error).message });
    }
  },

  unpauseHabit: async (id) => {
    try {
      await db.unpauseHabit(id);
      set((state) => ({
        habits: state.habits.map((habit) =>
          habit.id === id
            ? { ...habit, isPaused: false, pausedUntil: undefined }
            : habit
        ),
        error: null,
      }));
    } catch (error) {
      console.error("Error unpausing habit:", error);
      set({ error: (error as Error).message });
    }
  },

  toggleCompletion: async (habitId, date = getToday()) => {
    try {
      const { completions } = get();
      const isCompleted = get().isHabitCompletedOnDate(habitId, date);

      if (isCompleted) {
        await db.deleteCompletion(habitId, date);
        set({
          completions: completions.filter(
            (completion) =>
              !(completion.habitId === habitId && completion.date === date)
          ),
          error: null,
        });
      } else {
        const id = await db.addCompletion(habitId, date);
        set({
          completions: [...completions, { id, habitId, date }],
          error: null,
        });
      }
    } catch (error) {
      console.error("Error toggling completion:", error);
      set({ error: (error as Error).message });
    }
  },

  addGoal: async (input) => {
    try {
      const goal = await db.addGoal(input);
      set((state) => ({ goals: [...state.goals, goal], error: null }));
      return true;
    } catch (error) {
      console.error("Error adding goal:", error);
      set({ error: (error as Error).message });
      return false;
    }
  },

  updateGoal: async (id, patch) => {
    try {
      const goal = await db.updateGoal(id, patch);
      set((state) => ({
        goals: state.goals.map((item) => (item.id === id ? goal : item)),
        error: null,
      }));
      return true;
    } catch (error) {
      console.error("Error updating goal:", error);
      set({ error: (error as Error).message });
      return false;
    }
  },

  deleteGoal: async (id) => {
    try {
      await db.deleteGoal(id);
      set((state) => ({
        goals: state.goals.filter((goal) => goal.id !== id),
        error: null,
      }));
      return true;
    } catch (error) {
      console.error("Error deleting goal:", error);
      set({ error: (error as Error).message });
      return false;
    }
  },

  getCompletionsForDate: (date) => {
    const { completions } = get();
    return completions.filter((completion) => completion.date === date);
  },

  isHabitCompletedOnDate: (habitId, date) => {
    const { completions, habits } = get();
    const habit = habits.find((item) => item.id === habitId);
    if (habit && !isHabitActiveOnDateString(habit, date)) {
      return false;
    }
    return completions.some(
      (completion) =>
        completion.habitId === habitId && completion.date === date
    );
  },

  getActiveHabitsCount: (date = getToday()) => {
    const { habits } = get();
    return habits.filter((habit) => isHabitActiveOnDateString(habit, date))
      .length;
  },

  getInactiveHabitsCount: (date = getToday()) => {
    const { habits } = get();
    return habits.filter((habit) => !isHabitActiveOnDateString(habit, date))
      .length;
  },

  getTotalHabitsCount: () => {
    return get().habits.filter((habit) => !habit.isDeleted).length;
  },

  getDeletedHabits: () => {
    return get().habits.filter((habit) => habit.isDeleted);
  },

  getCompletedTodayCount: (date = getToday()) => {
    const { habits, completions } = get();
    const completedIds = new Set(
      completions
        .filter((completion) => completion.date === date)
        .map((completion) => completion.habitId)
    );
    return habits.filter(
      (habit) =>
        isHabitActiveOnDateString(habit, date) && completedIds.has(habit.id)
    ).length;
  },

  getCompletionRate: (date = getToday()) => {
    const { habits, completions } = get();
    const activeHabits = habits.filter((habit) =>
      isHabitActiveOnDateString(habit, date)
    );
    if (activeHabits.length === 0) return 0;
    const completedIds = new Set(
      completions
        .filter((completion) => completion.date === date)
        .map((completion) => completion.habitId)
    );
    const completed = activeHabits.filter((habit) =>
      completedIds.has(habit.id)
    ).length;
    return Math.round((completed / activeHabits.length) * 100);
  },

  getPerfectDaysCount: () => {
    const { habits, completions } = get();
    const activeHabits = habits.filter((habit) => !habit.isDeleted);
    if (activeHabits.length === 0) return 0;

    const dates = new Set(completions.map((completion) => completion.date));
    dates.add(getToday());

    let perfectDays = 0;
    dates.forEach((date) => {
      const activeForDate = activeHabits.filter((habit) =>
        isHabitActiveOnDateString(habit, date)
      );
      if (activeForDate.length === 0) return;

      const completedIds = new Set(
        completions
          .filter((completion) => completion.date === date)
          .map((completion) => completion.habitId)
      );
      if (activeForDate.every((habit) => completedIds.has(habit.id))) {
        perfectDays++;
      }
    });

    return perfectDays;
  },

  getHabitsForDay: (dayOfWeek) => {
    return get().habits.filter(
      (habit) =>
        !habit.isDeleted &&
        (!habit.daysOfWeek || habit.daysOfWeek.includes(dayOfWeek))
    );
  },
}));

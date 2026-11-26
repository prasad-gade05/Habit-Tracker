import React, { useMemo } from "react";
import { Flame, Table2 } from "lucide-react";
import { useHabitStore } from "../../stores/habitStore";
import { Habit, getToday } from "../../utils/dateUtils";
import {
  getActiveHabits,
  getHabitDots,
} from "../../utils/analyticsUtils";
import {
  calculateBestHabitStreak,
  calculateHabitStreak,
} from "../../utils/streakUtils";
import { cn } from "@/lib/utils";

const formatSchedule = (habit: Habit): string => {
  if (!habit.daysOfWeek || habit.daysOfWeek.length === 0) return "Daily";
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return habit.daysOfWeek
    .slice()
    .sort((a, b) => a - b)
    .map((day) => labels[day])
    .join(", ");
};

const HabitMatrix: React.FC = () => {
  const { habits, completions } = useHabitStore();
  const today = getToday();

  const rows = useMemo(() => {
    return getActiveHabits(habits)
      .map((habit) => {
        const dots = getHabitDots(habit, completions, 30, today);
        const scheduledDays = dots.filter((dot) => dot.scheduled).length;
        const completedDays = dots.filter((dot) => dot.completed).length;
        const totalCompletions = completions.filter(
          (completion) => completion.habitId === habit.id
        ).length;
        return {
          habit,
          dots,
          scheduledDays,
          completedDays,
          rate:
            scheduledDays > 0
              ? Math.round((completedDays / scheduledDays) * 100)
              : 0,
          currentStreak: calculateHabitStreak(habit, completions, today),
          bestStreak: calculateBestHabitStreak(habit, completions, today),
          totalCompletions,
        };
      })
      .sort(
        (a, b) =>
          b.currentStreak - a.currentStreak ||
          b.rate - a.rate ||
          a.habit.name.localeCompare(b.habit.name)
      );
  }, [habits, completions, today]);

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Table2 className="h-4 w-4 text-muted-foreground" />
            Habit matrix
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Streak health and last 30 days, habit by habit.
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] tabular-nums text-muted-foreground">
          {rows.length} habits
        </span>
      </div>

      {rows.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No active habits yet
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
            Add habits in the Overview section to compare streaks and
            consistency.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-2">
            {rows.map((row) => (
              <div
                key={row.habit.id}
                className="rounded-xl border border-border p-2.5 sm:p-3"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: row.habit.color || "#3B82F6",
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {row.habit.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatSchedule(row.habit)} • {row.totalCompletions} total
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-right">
                    <div>
                      <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                        30d
                      </p>
                      <p className="text-xs font-semibold tabular-nums text-foreground">
                        {row.rate}%
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                        Streak
                      </p>
                      <p className="flex items-center justify-end gap-0.5 text-xs font-semibold tabular-nums text-foreground">
                        {row.currentStreak > 0 && (
                          <Flame className="h-3 w-3 text-orange-500" />
                        )}
                        {row.currentStreak}d
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-wide text-muted-foreground">
                        Best
                      </p>
                      <p className="text-xs font-semibold tabular-nums text-foreground">
                        {row.bestStreak}d
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center gap-[3px]">
                  {row.dots.map((dot) => (
                    <span
                      key={dot.date}
                      title={`${dot.date}: ${
                        !dot.scheduled
                          ? "not scheduled"
                          : dot.completed
                            ? "completed"
                            : "missed"
                      }`}
                      className={cn(
                        "h-2.5 flex-1 rounded-[2px]",
                        !dot.scheduled
                          ? "bg-secondary/40"
                          : dot.completed
                            ? "bg-emerald-500"
                            : "bg-rose-500/20"
                      )}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-[2px] bg-emerald-500" />
              Completed
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-[2px] bg-rose-500/20" />
              Missed
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-[2px] bg-secondary/40" />
              Not scheduled
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export default HabitMatrix;

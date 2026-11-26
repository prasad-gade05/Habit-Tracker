import React, { useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useHabitStore } from "../../stores/habitStore";
import {
  Habit,
  addLocalDays,
  formatLocalDate,
  getToday,
  isHabitActiveOnDateString,
  isHabitExpiredOnDate,
  isHabitPausedOnDate,
  toStoredLocalDate,
} from "../../utils/dateUtils";
import { getGoalStatus } from "../../utils/goalUtils";
import { getDayStats } from "../../utils/analyticsUtils";
import { calculateHabitStreak } from "../../utils/streakUtils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import HabitModal from "../HabitModal";

interface OverviewHabitsProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

type Filter = "all" | "due" | "done" | "missed";

const FILTER_LABELS: Record<Filter, string> = {
  all: "All",
  due: "Due",
  done: "Done",
  missed: "Missed",
};

const formatSchedule = (habit: Habit): string => {
  if (!habit.daysOfWeek || habit.daysOfWeek.length === 0) {
    return "Every day";
  }
  const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return habit.daysOfWeek
    .slice()
    .sort((a, b) => a - b)
    .map((day) => labels[day])
    .join(", ");
};

const OverviewHabits: React.FC<OverviewHabitsProps> = ({
  selectedDate,
  onSelectDate,
}) => {
  const {
    habits,
    completions,
    goals,
    addHabit,
    updateHabit,
    deleteHabit,
    pauseHabit,
    unpauseHabit,
    toggleCompletion,
  } = useHabitStore();

  const today = getToday();
  const [filter, setFilter] = useState<Filter>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);

  const activeHabits = useMemo(
    () => habits.filter((habit) => !habit.isDeleted),
    [habits]
  );

  const completedIds = useMemo(
    () =>
      new Set(
        completions
          .filter((completion) => completion.date === selectedDate)
          .map((completion) => completion.habitId)
      ),
    [completions, selectedDate]
  );

  const counts = useMemo(() => {
    let due = 0;
    let done = 0;
    for (const habit of activeHabits) {
      if (!isHabitActiveOnDateString(habit, selectedDate)) continue;
      due += 1;
      if (completedIds.has(habit.id)) done += 1;
    }
    return {
      all: activeHabits.length,
      due,
      done,
      missed: due - done,
    };
  }, [activeHabits, completedIds, selectedDate]);

  const stats = getDayStats(habits, completions, selectedDate);

  const filteredHabits = useMemo(() => {
    const items = activeHabits.filter((habit) => {
      const active = isHabitActiveOnDateString(habit, selectedDate);
      const completed = completedIds.has(habit.id);
      if (filter === "due") return active;
      if (filter === "done") return active && completed;
      if (filter === "missed") return active && !completed;
      return true;
    });

    return items.sort((a, b) => {
      const rank = (habit: Habit) => {
        const active = isHabitActiveOnDateString(habit, selectedDate);
        const completed = completedIds.has(habit.id);
        if (active && !completed) return 0;
        if (active && completed) return 1;
        return 2;
      };
      return rank(a) - rank(b) || a.name.localeCompare(b.name);
    });
  }, [activeHabits, completedIds, filter, selectedDate]);

  const handleSaveHabit = (
    name: string,
    description?: string,
    color?: string,
    daysOfWeek?: number[],
    isTemporary?: boolean,
    durationDays?: number,
    endDate?: string,
    isPaused?: boolean,
    pausedUntil?: string
  ) => {
    if (editingHabit) {
      void updateHabit(
        editingHabit.id,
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
      toast.success("Habit updated");
    } else {
      void addHabit(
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
      toast.success("Habit created");
    }
    setEditingHabit(null);
  };

  const handlePauseToggle = (habit: Habit) => {
    if (isHabitPausedOnDate(habit, today)) {
      void unpauseHabit(habit.id);
      toast.success(`"${habit.name}" resumed`);
    } else {
      void pauseHabit(habit.id, addLocalDays(today, 7));
      toast.success(`"${habit.name}" paused for 7 days`);
    }
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    void deleteHabit(deleteTarget.id);
    toast.success(`"${deleteTarget.name}" moved to deleted habits`);
    setDeleteTarget(null);
  };

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-foreground">Habits</h3>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground">
              {stats.completed}/{stats.active || 0}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {formatLocalDate(selectedDate, "EEEE, MMM d")}
            {stats.hasData
              ? ` • ${stats.percent}% complete`
              : " • nothing scheduled"}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          className="h-8 self-start rounded-full px-3 text-xs sm:self-auto"
          onClick={() => {
            setEditingHabit(null);
            setIsModalOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          New habit
        </Button>
      </div>

      {selectedDate !== today && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 sm:px-5">
          <span className="flex items-center gap-1.5">
            <History className="h-3.5 w-3.5" />
            Viewing {formatLocalDate(selectedDate, "MMM d, yyyy")}. Toggles
            update that day only.
          </span>
          <button
            type="button"
            onClick={() => onSelectDate(today)}
            className="flex items-center gap-0.5 font-medium underline-offset-2 hover:underline"
          >
            Back to today
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto px-4 py-3 no-scrollbar sm:px-5">
        {(Object.keys(FILTER_LABELS) as Filter[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              filter === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            )}
          >
            {FILTER_LABELS[item]}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                filter === item
                  ? "bg-primary-foreground/20"
                  : "bg-secondary text-foreground/70"
              )}
            >
              {counts[item]}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-2 px-4 pb-4 sm:px-5 sm:pb-5">
        {filteredHabits.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border px-4 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              {activeHabits.length === 0
                ? "No habits yet"
                : "No habits match this filter"}
            </p>
            <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
              {activeHabits.length === 0
                ? "Create your first habit to start building your daily rhythm."
                : "Try another filter or pick a different day."}
            </p>
            {activeHabits.length === 0 && (
              <Button
                type="button"
                size="sm"
                className="mt-3 h-8 rounded-full px-3 text-xs"
                onClick={() => {
                  setEditingHabit(null);
                  setIsModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Create a habit
              </Button>
            )}
          </div>
        ) : (
          filteredHabits.map((habit) => {
            const color = habit.color || "#3B82F6";
            const active = isHabitActiveOnDateString(habit, selectedDate);
            const completed = completedIds.has(habit.id);
            const paused = isHabitPausedOnDate(habit, selectedDate);
            const expired = isHabitExpiredOnDate(habit, selectedDate);
            const createdDate = toStoredLocalDate(habit.createdAt);
            const startsLater = Boolean(
              createdDate && selectedDate < createdDate
            );
            const disabled = !active && !completed;
            const streak = calculateHabitStreak(
              habit,
              completions,
              selectedDate
            );
            const linkedGoals = goals.filter(
              (goal) =>
                goal.habitIds.includes(habit.id) &&
                getGoalStatus(goal, today) !== "completed"
            );

            return (
              <div
                key={habit.id}
                className={cn(
                  "group relative flex items-center gap-3 rounded-xl border p-3 transition-colors sm:p-3.5",
                  completed
                    ? "border-emerald-500/25 bg-emerald-500/[0.06]"
                    : "border-border bg-background/40 hover:bg-secondary/40",
                  disabled && "opacity-60"
                )}
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => void toggleCompletion(habit.id, selectedDate)}
                  aria-label={
                    completed
                      ? `Mark ${habit.name} incomplete`
                      : `Mark ${habit.name} complete`
                  }
                  aria-pressed={completed}
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90",
                    disabled ? "cursor-not-allowed" : "hover:scale-105"
                  )}
                  style={{
                    borderColor: color,
                    backgroundColor: completed ? color : "transparent",
                  }}
                >
                  {completed ? (
                    <Check
                      className="h-5 w-5 animate-check-pop text-white"
                      strokeWidth={3}
                    />
                  ) : (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h4
                      className={cn(
                        "truncate text-sm font-semibold text-foreground",
                        completed && "text-muted-foreground line-through"
                      )}
                    >
                      {habit.name}
                    </h4>
                    {paused && (
                      <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                        Paused
                      </span>
                    )}
                    {expired && (
                      <span className="rounded-full bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-600 dark:text-rose-400">
                        Ended
                      </span>
                    )}
                    {!paused && !expired && !active && !completed && (
                      <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {startsLater ? "Starts later" : "Not due"}
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                    <span>{formatSchedule(habit)}</span>
                    {habit.isTemporary && habit.endDate && !expired && (
                      <>
                        <span className="text-border">•</span>
                        <span>
                          Ends {formatLocalDate(habit.endDate, "MMM d")}
                        </span>
                      </>
                    )}
                    {paused && habit.pausedUntil && (
                      <>
                        <span className="text-border">•</span>
                        <span>
                          Until {formatLocalDate(habit.pausedUntil, "MMM d")}
                        </span>
                      </>
                    )}
                    {streak > 0 && (
                      <>
                        <span className="text-border">•</span>
                        <span className="font-medium text-orange-500">
                          {streak}d streak
                        </span>
                      </>
                    )}
                  </div>

                  {habit.description && (
                    <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">
                      {habit.description}
                    </p>
                  )}

                  {linkedGoals.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {linkedGoals.slice(0, 2).map((goal) => (
                        <span
                          key={goal.id}
                          title={`Goal: ${goal.name}`}
                          className="inline-flex max-w-[140px] items-center gap-1 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          <span
                            className="h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: goal.color }}
                          />
                          <span className="truncate">{goal.name}</span>
                        </span>
                      ))}
                      {linkedGoals.length > 2 && (
                        <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          +{linkedGoals.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    title="Edit habit"
                    onClick={() => {
                      setEditingHabit(habit);
                      setIsModalOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    title={
                      isHabitPausedOnDate(habit, today)
                        ? "Resume habit"
                        : "Pause for 7 days"
                    }
                    onClick={() => handlePauseToggle(habit)}
                  >
                    {isHabitPausedOnDate(habit, today) ? (
                      <Play className="h-3.5 w-3.5" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-rose-500"
                    title="Delete habit"
                    onClick={() => setDeleteTarget(habit)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <HabitModal
        open={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) setEditingHabit(null);
        }}
        habit={editingHabit}
        onConfirm={handleSaveHabit}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete habit?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" will be moved to deleted habits. Its
              history stays available, and you can restore it from Settings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete habit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OverviewHabits;

import React, { useMemo, useState } from "react";
import {
  CalendarRange,
  Gauge,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useHabitStore } from "../stores/habitStore";
import {
  Goal,
  GoalMetrics,
  GoalStatus,
  getGoalDateSpan,
  getGoalDailyLabel,
  getGoalMetrics,
  getGoalStatus,
  getGoalStatusLabel,
  getGoalTimeLabel,
} from "../utils/goalUtils";
import { formatLocalDate, getToday } from "../utils/dateUtils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import SectionHeader from "./SectionHeader";
import GoalModal from "./GoalModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type GoalFilter = "all" | GoalStatus;

const FILTERS: GoalFilter[] = ["all", "active", "upcoming", "completed"];

const statusStyles: Record<GoalStatus, string> = {
  active:
    "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  upcoming:
    "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
  completed:
    "bg-secondary text-muted-foreground border-border",
};

const GoalProgressBar: React.FC<{
  value: number;
  color: string;
  className?: string;
}> = ({ value, color, className }) => (
  <div className={cn("h-1.5 overflow-hidden rounded-full bg-secondary", className)}>
    <div
      className="h-full rounded-full transition-all duration-500"
      style={{
        width: `${Math.min(100, Math.max(0, value))}%`,
        backgroundColor: color,
      }}
    />
  </div>
);

const GoalCard: React.FC<{
  goal: Goal;
  metrics: GoalMetrics;
  onEdit: () => void;
  onDelete: () => void;
}> = ({ goal, metrics, onEdit, onDelete }) => {
  const paceTone =
    metrics.status === "completed"
      ? "text-muted-foreground"
      : metrics.pacePercent >= 100
        ? "text-emerald-600 dark:text-emerald-400"
        : metrics.pacePercent >= 90
          ? "text-amber-600 dark:text-amber-400"
          : "text-rose-600 dark:text-rose-400";
  const paceLabel =
    metrics.status === "upcoming"
      ? "Not started yet"
      : metrics.status === "completed"
        ? "Goal window finished"
        : metrics.pacePercent >= 100
          ? "Ahead of pace"
          : metrics.pacePercent >= 90
            ? "On pace"
            : "Behind pace";
  const dailyLabel =
    metrics.status === "active"
      ? "Today"
      : metrics.status === "upcoming"
        ? "Start"
        : "Final day";

  return (
    <article className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: goal.color }}
      />
      <div className="p-4 pt-5 sm:p-5 sm:pt-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: goal.color }}
              />
              <h3 className="truncate text-base font-semibold text-foreground">
                {goal.name}
              </h3>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <CalendarRange className="h-3 w-3" />
                {getGoalDateSpan(goal)}
              </span>
            </p>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
              statusStyles[metrics.status]
            )}
          >
            {getGoalStatusLabel(metrics.status)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {metrics.linkedHabits.length === 0 ? (
            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
              No active linked habits
            </span>
          ) : (
            metrics.linkedHabits.map((habit) => (
              <span
                key={habit.id}
                className="inline-flex max-w-[160px] items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground"
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: habit.color || "#3B82F6" }}
                />
                <span className="truncate">{habit.name}</span>
                {metrics.pausedHabits.some((paused) => paused.id === habit.id) && (
                  <span className="text-amber-500">paused</span>
                )}
              </span>
            ))
          )}
        </div>

        {metrics.pausedHabits.length > 0 && (
          <p className="mt-2 text-[10px] text-amber-600 dark:text-amber-400">
            {metrics.pausedHabits.length} paused habit
            {metrics.pausedHabits.length === 1 ? "" : "s"} excluded from
            progress.
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-secondary/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {dailyLabel}
              </p>
              <span className="text-[10px] tabular-nums text-muted-foreground">
                {metrics.dailyPercent}%
              </span>
            </div>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
              {metrics.dailyTarget > 0
                ? `${metrics.dailyCompleted}/${metrics.dailyTarget}`
                : "—"}
            </p>
            <GoalProgressBar
              value={metrics.dailyPercent}
              color={goal.color}
              className="mt-2"
            />
            <p className="mt-1.5 text-[10px] text-muted-foreground">
              {getGoalDailyLabel(metrics)}
            </p>
          </div>

          <div className="rounded-xl bg-secondary/50 p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Overall
              </p>
              <span className="text-[10px] tabular-nums text-muted-foreground">
                {metrics.overallPercent}%
              </span>
            </div>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
              {metrics.overallPercent}%
            </p>
            <GoalProgressBar
              value={metrics.overallPercent}
              color={goal.color}
              className="mt-2"
            />
            <p className="mt-1.5 text-[10px] text-muted-foreground">
              {metrics.completedActions}/{metrics.totalTargetActions} actions
            </p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-border px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              <Gauge className="h-3 w-3" />
              Pace
            </span>
            <span className={cn("text-[10px] font-semibold", paceTone)}>
              {metrics.status === "active"
                ? `${metrics.pacePercent}% • ${paceLabel}`
                : paceLabel}
            </span>
          </div>
          <GoalProgressBar
            value={
              metrics.status === "active"
                ? Math.min(100, metrics.pacePercent)
                : metrics.status === "completed"
                  ? metrics.overallPercent
                  : 0
            }
            color={goal.color}
            className="mt-2 h-1"
          />
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
            <span>Timeline</span>
            <span className="tabular-nums">{getGoalTimeLabel(metrics)}</span>
          </div>
          <div
            className="mt-2 grid gap-[3px]"
            style={{
              gridTemplateColumns: "repeat(auto-fill, minmax(7px, 1fr))",
            }}
          >
            {metrics.dayCells.map((cell) => {
              const alpha =
                cell.percent >= 100
                  ? ""
                  : cell.percent >= 50
                    ? "B3"
                    : cell.percent > 0
                      ? "66"
                      : "";
              return (
                <span
                  key={cell.date}
                  title={`${formatLocalDate(cell.date, "MMM d")}: ${
                    cell.target > 0
                      ? `${cell.completed}/${cell.target} completed`
                      : "no habits due"
                  }`}
                  className={cn(
                    "aspect-square rounded-[2px]",
                    cell.percent === 0 && "bg-secondary",
                    cell.isFuture && "opacity-40",
                    cell.isToday && "ring-1 ring-foreground/60"
                  )}
                  style={
                    cell.percent > 0
                      ? { backgroundColor: `${goal.color}${alpha}` }
                      : undefined
                  }
                />
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-[2px] bg-secondary" />
              Missed / future
            </span>
            <span className="flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-[2px]"
                style={{ backgroundColor: `${goal.color}66` }}
              />
              Partial
            </span>
            <span className="flex items-center gap-1">
              <span
                className="h-2 w-2 rounded-[2px]"
                style={{ backgroundColor: goal.color }}
              />
              Complete
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-[2px] bg-secondary ring-1 ring-foreground/60" />
              Today
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end gap-1 border-t border-border pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            onClick={onEdit}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs text-muted-foreground hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this goal?</AlertDialogTitle>
                <AlertDialogDescription>
                  "{goal.name}" will be removed. Your habits and completions
                  stay untouched.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={onDelete}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete goal
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </article>
  );
};

const GoalsSection: React.FC = () => {
  const { goals, habits, completions, deleteGoal } = useHabitStore();
  const today = getToday();
  const [filter, setFilter] = useState<GoalFilter>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const metricsByGoal = useMemo(() => {
    const map = new Map<string, GoalMetrics>();
    for (const goal of goals) {
      map.set(goal.id, getGoalMetrics(goal, habits, completions, today));
    }
    return map;
  }, [goals, habits, completions, today]);

  const counts = useMemo(() => {
    const result: Record<GoalFilter, number> = {
      all: goals.length,
      active: 0,
      upcoming: 0,
      completed: 0,
    };
    for (const goal of goals) {
      result[getGoalStatus(goal, today)] += 1;
    }
    return result;
  }, [goals, today]);

  const visibleGoals = useMemo(() => {
    const rank: Record<GoalStatus, number> = {
      active: 0,
      upcoming: 1,
      completed: 2,
    };
    return goals
      .filter(
        (goal) =>
          filter === "all" || getGoalStatus(goal, today) === filter
      )
      .slice()
      .sort((a, b) => {
        const statusA = getGoalStatus(a, today);
        const statusB = getGoalStatus(b, today);
        if (statusA !== statusB) return rank[statusA] - rank[statusB];
        if (statusA === "completed") return b.endDate.localeCompare(a.endDate);
        return a.endDate.localeCompare(b.endDate);
      });
  }, [goals, filter, today]);

  const handleDelete = async (goal: Goal) => {
    const deleted = await deleteGoal(goal.id);
    if (deleted) {
      toast.success(`"${goal.name}" deleted`);
    } else {
      toast.error("Could not delete the goal.");
    }
  };

  return (
    <section id="goals" className="scroll-mt-24">
      <SectionHeader
        eyebrow="Goals & sprints"
        title="Turn habits into a finish line"
        description="Bundle habits into a fixed window, watch the daily target, and compare your pace against where you should be."
        action={
          <Button
            type="button"
            className="h-9 rounded-full px-4"
            onClick={() => {
              setEditingGoal(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            New goal
          </Button>
        }
      />

      <div className="mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors",
              filter === item
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground"
            )}
          >
            {item === "all" ? "All goals" : getGoalStatusLabel(item)}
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

      {goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
            <Target className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-foreground">
            No goals yet
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Create a sprint, link a few habits, and give your routine a clear
            finish line.
          </p>
          <Button
            type="button"
            className="mt-4 h-9 rounded-full px-4"
            onClick={() => {
              setEditingGoal(null);
              setIsModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Create your first goal
          </Button>
        </div>
      ) : visibleGoals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">
          No {filter === "all" ? "" : filter} goals right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 justify-items-center sm:grid-cols-2 lg:grid-cols-3">
          {visibleGoals.map((goal) => {
            const metrics = metricsByGoal.get(goal.id);
            if (!metrics) return null;
            return (
              <GoalCard
                key={goal.id}
                goal={goal}
                metrics={metrics}
                onEdit={() => {
                  setEditingGoal(goal);
                  setIsModalOpen(true);
                }}
                onDelete={() => void handleDelete(goal)}
              />
            );
          })}
        </div>
      )}

      <GoalModal
        open={isModalOpen}
        onOpenChange={(open) => {
          setIsModalOpen(open);
          if (!open) setEditingGoal(null);
        }}
        goal={editingGoal}
      />
    </section>
  );
};

export default GoalsSection;

import React, { useEffect, useMemo, useState } from "react";
import { CalendarRange, Clock3, Link2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useHabitStore } from "../stores/habitStore";
import {
  addLocalDays,
  diffDays,
  formatLocalDate,
  getToday,
} from "../utils/dateUtils";
import {
  GOAL_NAME_MAX_LENGTH,
  Goal,
  formatGoalSummary,
  getGoalTotalDays,
} from "../utils/goalUtils";
import ColorPicker from "./ColorPicker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface GoalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: Goal | null;
}

type DateMode = "duration" | "range";

const DURATION_PRESETS = [7, 14, 30, 45, 90, 180];
const MAX_DURATION_DAYS = 3650;

const GoalModal: React.FC<GoalModalProps> = ({ open, onOpenChange, goal }) => {
  const { habits, addGoal, updateGoal } = useHabitStore();
  const today = getToday();
  const activeHabits = useMemo(
    () => habits.filter((habit) => !habit.isDeleted),
    [habits]
  );

  const [name, setName] = useState("");
  const [color, setColor] = useState("#10B981");
  const [habitIds, setHabitIds] = useState<string[]>([]);
  const [mode, setMode] = useState<DateMode>("duration");
  const [startDate, setStartDate] = useState(today);
  const [durationDays, setDurationDays] = useState(30);
  const [endDate, setEndDate] = useState(addLocalDays(today, 29));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (goal) {
      setName(goal.name);
      setColor(goal.color);
      setHabitIds(goal.habitIds);
      setMode("range");
      setStartDate(goal.startDate);
      setEndDate(goal.endDate);
      setDurationDays(getGoalTotalDays(goal));
    } else {
      setName("");
      setColor("#10B981");
      setHabitIds([]);
      setMode("duration");
      setStartDate(today);
      setDurationDays(30);
      setEndDate(addLocalDays(today, 29));
    }
    setError("");
    setSaving(false);
  }, [open, goal, today]);

  const previewEnd =
    mode === "duration"
      ? addLocalDays(startDate, Math.max(1, durationDays) - 1)
      : endDate;
  const totalDays =
    startDate && previewEnd ? diffDays(previewEnd, startDate) + 1 : 0;
  const selectedHabits = activeHabits.filter((habit) =>
    habitIds.includes(habit.id)
  );

  const switchMode = (nextMode: DateMode) => {
    if (nextMode === mode) return;
    if (nextMode === "duration") {
      setDurationDays(Math.max(1, diffDays(endDate, startDate) + 1));
    } else {
      setEndDate(addLocalDays(startDate, Math.max(1, durationDays) - 1));
    }
    setMode(nextMode);
    setError("");
  };

  const handleStartDateChange = (value: string) => {
    setStartDate(value);
    if (mode === "range" && value > endDate) {
      setEndDate(value);
    }
    setError("");
  };

  const handleDurationChange = (value: string) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return;
    setDurationDays(
      Math.min(MAX_DURATION_DAYS, Math.max(1, Math.round(parsed)))
    );
    setError("");
  };

  const toggleHabit = (habitId: string) => {
    setHabitIds((current) =>
      current.includes(habitId)
        ? current.filter((id) => id !== habitId)
        : [...current, habitId]
    );
    setError("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Give the goal a name.");
      return;
    }
    if (!startDate || !previewEnd) {
      setError("Choose a start and end date.");
      return;
    }
    if (totalDays < 1) {
      setError("The end date must be on or after the start date.");
      return;
    }
    if (selectedHabits.length === 0) {
      setError("Link at least one habit to this goal.");
      return;
    }

    setSaving(true);
    const payload = {
      name: trimmedName.slice(0, GOAL_NAME_MAX_LENGTH),
      color,
      startDate,
      endDate: previewEnd,
      habitIds: selectedHabits.map((habit) => habit.id),
    };

    const saved = goal
      ? await updateGoal(goal.id, payload)
      : await addGoal(payload);
    setSaving(false);

    if (saved) {
      toast.success(goal ? "Goal updated" : "Goal created");
      onOpenChange(false);
    } else {
      setError("Could not save the goal. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-500" />
            {goal ? "Edit goal" : "New goal"}
          </DialogTitle>
          <DialogDescription>
            Link a few habits, choose a time window, and track the sprint from
            start to finish.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="goal-name"
              className="text-sm font-medium text-foreground"
            >
              Goal name
            </label>
            <Input
              id="goal-name"
              value={name}
              maxLength={GOAL_NAME_MAX_LENGTH}
              placeholder="e.g. Morning reset"
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              autoFocus
            />
            <p className="text-right text-[11px] text-muted-foreground">
              {name.length}/{GOAL_NAME_MAX_LENGTH}
            </p>
          </div>

          <ColorPicker selectedColor={color} onColorChange={setColor} />

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Date window</p>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
              <button
                type="button"
                onClick={() => switchMode("duration")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  mode === "duration"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Clock3 className="h-3.5 w-3.5" />
                Duration
              </button>
              <button
                type="button"
                onClick={() => switchMode("range")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                  mode === "range"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <CalendarRange className="h-3.5 w-3.5" />
                Date range
              </button>
            </div>

            {mode === "duration" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-start"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Start date
                  </label>
                  <Input
                    id="goal-start"
                    type="date"
                    value={startDate}
                    onChange={(event) =>
                      handleStartDateChange(event.target.value)
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-duration"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Duration (days)
                  </label>
                  <Input
                    id="goal-duration"
                    type="number"
                    min={1}
                    max={MAX_DURATION_DAYS}
                    value={durationDays}
                    onChange={(event) =>
                      handleDurationChange(event.target.value)
                    }
                  />
                </div>
                <div className="col-span-full flex flex-wrap gap-1.5">
                  {DURATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDurationDays(preset);
                        setError("");
                      }}
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        durationDays === preset
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {preset}d
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-range-start"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Start date
                  </label>
                  <Input
                    id="goal-range-start"
                    type="date"
                    value={startDate}
                    onChange={(event) =>
                      handleStartDateChange(event.target.value)
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-range-end"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    End date
                  </label>
                  <Input
                    id="goal-range-end"
                    type="date"
                    min={startDate}
                    value={endDate}
                    onChange={(event) => {
                      setEndDate(event.target.value);
                      setError("");
                    }}
                  />
                </div>
                <p className="col-span-full text-xs text-muted-foreground">
                  {totalDays > 0
                    ? `${totalDays} inclusive day${totalDays === 1 ? "" : "s"} selected`
                    : "End date must be on or after the start date."}
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3.5">
            <p className="text-xs font-medium uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
              Live preview
            </p>
            <p className="mt-1 text-sm font-semibold text-foreground">
              {name.trim() || "Untitled goal"}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {totalDays > 0
                ? formatGoalSummary(startDate, totalDays)
                : "Choose a valid date window"}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {selectedHabits.length} linked habit
              {selectedHabits.length === 1 ? "" : "s"} • ends{" "}
              {totalDays > 0
                ? formatLocalDate(previewEnd, "MMM d, yyyy")
                : "—"}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                <Link2 className="h-3.5 w-3.5 text-muted-foreground" />
                Link habits
              </p>
              {activeHabits.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setHabitIds(
                      habitIds.length === activeHabits.length
                        ? []
                        : activeHabits.map((habit) => habit.id)
                    )
                  }
                  className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  {habitIds.length === activeHabits.length
                    ? "Clear all"
                    : "Select all"}
                </button>
              )}
            </div>

            {activeHabits.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-xs text-muted-foreground">
                No active habits yet. Create a habit first, then link it to a
                goal.
              </p>
            ) : (
              <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-border p-2">
                {activeHabits.map((habit) => {
                  const checked = habitIds.includes(habit.id);
                  return (
                    <label
                      key={habit.id}
                      htmlFor={`goal-habit-${habit.id}`}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors",
                        checked ? "bg-secondary/70" : "hover:bg-secondary/40"
                      )}
                    >
                      <Checkbox
                        id={`goal-habit-${habit.id}`}
                        checked={checked}
                        onCheckedChange={() => toggleHabit(habit.id)}
                      />
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: habit.color || "#3B82F6",
                        }}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                        {habit.name}
                      </span>
                      {habit.isPaused && (
                        <span className="rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                          Paused
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : goal ? "Save changes" : "Create goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default GoalModal;

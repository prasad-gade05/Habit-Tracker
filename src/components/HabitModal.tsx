import React, { useEffect, useState } from "react";
import { CalendarClock, PauseCircle, Repeat } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import ColorPicker from "./ColorPicker";
import {
  addLocalDays,
  diffDays,
  formatLocalDate,
  getToday,
} from "../utils/dateUtils";

interface HabitModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  habit?: {
    id: string;
    name: string;
    description?: string;
    color?: string;
    daysOfWeek?: number[];
    isTemporary?: boolean;
    durationDays?: number;
    endDate?: string;
    isPaused?: boolean;
    pausedUntil?: string;
  } | null;
  onConfirm: (
    name: string,
    description?: string,
    color?: string,
    daysOfWeek?: number[],
    isTemporary?: boolean,
    durationDays?: number,
    endDate?: string,
    isPaused?: boolean,
    pausedUntil?: string
  ) => void;
}

const DAYS = [
  { id: 0, short: "Sun", long: "Sunday" },
  { id: 1, short: "Mon", long: "Monday" },
  { id: 2, short: "Tue", long: "Tuesday" },
  { id: 3, short: "Wed", long: "Wednesday" },
  { id: 4, short: "Thu", long: "Thursday" },
  { id: 5, short: "Fri", long: "Friday" },
  { id: 6, short: "Sat", long: "Saturday" },
];

const HabitModal: React.FC<HabitModalProps> = ({
  open,
  onOpenChange,
  habit,
  onConfirm,
}) => {
  const today = getToday();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("#3B82F6");
  const [error, setError] = useState("");
  const [isDaySpecific, setIsDaySpecific] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [isTemporary, setIsTemporary] = useState(false);
  const [durationDays, setDurationDays] = useState(7);
  const [isPaused, setIsPaused] = useState(false);
  const [pauseDays, setPauseDays] = useState(7);

  useEffect(() => {
    if (!open) return;

    setName(habit?.name || "");
    setDescription(habit?.description || "");
    setColor(habit?.color || "#3B82F6");
    setError("");

    if (habit?.daysOfWeek && habit.daysOfWeek.length > 0) {
      setIsDaySpecific(true);
      setSelectedDays(habit.daysOfWeek);
    } else {
      setIsDaySpecific(false);
      setSelectedDays([]);
    }

    setIsTemporary(habit?.isTemporary || false);
    if (habit?.durationDays) {
      setDurationDays(Math.max(1, habit.durationDays));
    } else if (habit?.endDate) {
      setDurationDays(Math.max(1, diffDays(habit.endDate, today) + 1));
    } else {
      setDurationDays(7);
    }

    setIsPaused(habit?.isPaused || false);
    if (habit?.isPaused && habit.pausedUntil) {
      setPauseDays(Math.max(1, diffDays(habit.pausedUntil, today)));
    } else {
      setPauseDays(7);
    }
  }, [open, habit, today]);

  const endPreview = addLocalDays(today, Math.max(1, durationDays) - 1);
  const pausePreview = addLocalDays(today, Math.max(1, pauseDays));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (!name.trim()) {
      setError("Habit name is required.");
      return;
    }
    if (isDaySpecific && selectedDays.length === 0) {
      setError("Pick at least one day for this habit.");
      return;
    }

    const daysToSave =
      isDaySpecific && selectedDays.length > 0 ? selectedDays : undefined;

    onConfirm(
      name.trim(),
      description.trim() || undefined,
      color,
      daysToSave,
      isTemporary,
      isTemporary ? Math.max(1, durationDays) : undefined,
      isTemporary ? endPreview : undefined,
      isPaused,
      isPaused ? pausePreview : undefined
    );
    onOpenChange(false);
  };

  const toggleDay = (dayId: number) => {
    setSelectedDays((current) =>
      current.includes(dayId)
        ? current.filter((id) => id !== dayId)
        : [...current, dayId]
    );
    setError("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{habit ? "Edit habit" : "New habit"}</DialogTitle>
          <DialogDescription>
            Keep it small enough to do on a bad day.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label
              htmlFor="habit-name"
              className="text-sm font-medium text-foreground"
            >
              Name
            </label>
            <Input
              id="habit-name"
              placeholder="e.g. Read 10 pages"
              value={name}
              maxLength={80}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              autoFocus
            />
            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="habit-description"
              className="text-sm font-medium text-foreground"
            >
              Description <span className="text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id="habit-description"
              placeholder="Why does this matter?"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={2}
            />
          </div>

          <ColorPicker selectedColor={color} onColorChange={setColor} />

          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-2">
              <Repeat className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Schedule</p>
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={isDaySpecific}
                onCheckedChange={(checked) => {
                  setIsDaySpecific(Boolean(checked));
                  if (!checked) setSelectedDays([]);
                }}
              />
              Only on specific days
            </label>

            {isDaySpecific && (
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-7 gap-1">
                  {DAYS.map((day) => {
                    const selected = selectedDays.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        title={day.long}
                        aria-pressed={selected}
                        onClick={() => toggleDay(day.id)}
                        className={`rounded-lg border py-1.5 text-[10px] font-medium transition-colors ${
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedDays(
                        selectedDays.length === 7
                          ? []
                          : [0, 1, 2, 3, 4, 5, 6]
                      )
                    }
                    className="text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                  >
                    {selectedDays.length === 7 ? "Clear days" : "Select all"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Duration</p>
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={isTemporary}
                onCheckedChange={(checked) => setIsTemporary(Boolean(checked))}
              />
              Make this a temporary habit
            </label>

            {isTemporary && (
              <div className="mt-3 flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  value={durationDays}
                  onChange={(event) =>
                    setDurationDays(
                      Math.max(1, Math.min(3650, Number(event.target.value)))
                    )
                  }
                  className="h-8 w-24 text-xs"
                  aria-label="Duration in days"
                />
                <span className="text-xs text-muted-foreground">
                  days, ending {formatLocalDate(endPreview, "MMM d, yyyy")}
                </span>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-border p-3">
            <div className="flex items-center gap-2">
              <PauseCircle className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Pause</p>
            </div>
            <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <Checkbox
                checked={isPaused}
                onCheckedChange={(checked) => setIsPaused(Boolean(checked))}
              />
              Pause this habit
            </label>

            {isPaused && (
              <div className="mt-3 flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  value={pauseDays}
                  onChange={(event) =>
                    setPauseDays(
                      Math.max(1, Math.min(3650, Number(event.target.value)))
                    )
                  }
                  className="h-8 w-24 text-xs"
                  aria-label="Pause duration in days"
                />
                <span className="text-xs text-muted-foreground">
                  days, until {formatLocalDate(pausePreview, "MMM d, yyyy")}
                </span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">{habit ? "Save changes" : "Create habit"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default HabitModal;

import React, { useState } from "react";
import { ArchiveRestore, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useHabitStore } from "../stores/habitStore";
import { Habit, formatLocalDate } from "../utils/dateUtils";
import { format } from "date-fns";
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

const DeletedHabitsManager: React.FC = () => {
  const { habits, restoreHabit, deleteHabitPermanently } = useHabitStore();
  const [deleteTarget, setDeleteTarget] = useState<Habit | null>(null);
  const deletedHabits = habits.filter((habit) => habit.isDeleted);

  const handleRestore = (habit: Habit) => {
    void restoreHabit(habit.id);
    toast.success(`"${habit.name}" restored`);
  };

  const handlePermanentDelete = () => {
    if (!deleteTarget) return;
    void deleteHabitPermanently(deleteTarget.id);
    toast.success(`"${deleteTarget.name}" permanently deleted`);
    setDeleteTarget(null);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <ArchiveRestore className="h-4 w-4 text-muted-foreground" />
            Deleted habits
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Restore a habit or remove its history for good.
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] tabular-nums text-muted-foreground">
          {deletedHabits.length}
        </span>
      </div>

      {deletedHabits.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center">
          <p className="text-xs text-muted-foreground">
            Nothing deleted. Habits you remove from Overview land here.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {deletedHabits.map((habit) => (
            <div
              key={habit.id}
              className="flex flex-col gap-2 rounded-xl border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full opacity-70"
                    style={{
                      backgroundColor: habit.color || "#3B82F6",
                    }}
                  />
                  <p className="truncate text-sm font-medium text-foreground">
                    {habit.name}
                  </p>
                </div>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  {habit.deletedAt
                    ? `Deleted ${format(new Date(habit.deletedAt), "MMM d, yyyy")}`
                    : "Deleted"}
                  {habit.isTemporary && habit.endDate
                    ? ` • was ending ${formatLocalDate(habit.endDate, "MMM d, yyyy")}`
                    : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => handleRestore(habit)}
                >
                  <RotateCcw className="h-3 w-3" />
                  Restore
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[11px] text-muted-foreground hover:text-rose-500"
                  onClick={() => setDeleteTarget(habit)}
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete permanently?</AlertDialogTitle>
            <AlertDialogDescription>
              "{deleteTarget?.name}" and all of its completion history will be
              removed from the database, analytics, and linked goals. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePermanentDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default DeletedHabitsManager;

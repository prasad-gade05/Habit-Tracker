import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  Database,
  Download,
  Monitor,
  Moon,
  Palette,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { db, resetDatabase } from "../lib/db";
import { useHabitStore } from "../stores/habitStore";
import { useTheme } from "./theme-provider";
import { getToday } from "../utils/dateUtils";
import SectionHeader from "./SectionHeader";
import DeletedHabitsManager from "./DeletedHabitsManager";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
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

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const SettingsSection: React.FC = () => {
  const { habits, completions, goals, fetchAllData } = useHabitStore();
  const { theme, setTheme } = useTheme();
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeHabits = habits.filter((habit) => !habit.isDeleted).length;
  const deletedHabits = habits.filter((habit) => habit.isDeleted).length;

  const handleExport = async () => {
    try {
      const data = await db.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `habit-tracker-backup-${getToday()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Backup exported");
    } catch (error) {
      console.error("Export failed:", error);
      toast.error("Could not export your data.");
    }
  };

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImporting(true);
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const summary = await db.importData(json);
      await fetchAllData();
      toast.success(
        `Imported ${summary.habits} habits, ${summary.completions} completions, and ${summary.goals} goals.`
      );
    } catch (error) {
      console.error("Import failed:", error);
      toast.error(
        error instanceof Error ? error.message : "Could not import that file."
      );
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteAll = async () => {
    if (deleteConfirmation !== "DELETE ALL DATA") return;
    try {
      await resetDatabase();
      await fetchAllData();
      setDeleteConfirmation("");
      toast.success("All data deleted");
    } catch (error) {
      console.error("Delete failed:", error);
      toast.error("Could not delete your data.");
    }
  };

  return (
    <section id="settings" className="scroll-mt-24">
      <SectionHeader
        eyebrow="Settings"
        title="Keep your data yours"
        description="Choose how the app looks, recover deleted habits, and keep a backup of everything stored in this browser."
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Palette className="h-4 w-4 text-muted-foreground" />
              Theme
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Pick the look that fits your desk.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {THEMES.map((item) => {
                const Icon = item.icon;
                const selected = theme === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setTheme(item.value)}
                    aria-pressed={selected}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-xl border px-2 py-3 text-xs font-medium transition-colors",
                      selected
                        ? "border-primary bg-secondary text-foreground"
                        : "border-border text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <DeletedHabitsManager />
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Database className="h-4 w-4 text-muted-foreground" />
              Data management
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Everything lives in IndexedDB on this device. Export a backup
              before clearing browser data.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-secondary/50 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Active habits
                </p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                  {activeHabits}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Completions
                </p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                  {completions.length}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Goals
                </p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                  {goals.length}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-3">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Deleted habits
                </p>
                <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                  {deletedHabits}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                className="h-9 justify-start text-xs"
                onClick={() => void handleExport()}
              >
                <Download className="h-3.5 w-3.5" />
                Export backup
              </Button>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9 justify-start text-xs"
                    disabled={importing}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {importing ? "Importing..." : "Import backup"}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Replace all current data?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Importing a backup clears the habits, completions, and
                      goals currently in this browser. The file is validated
                      first; an invalid backup will not change anything.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose backup file
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />

            <p className="mt-3 text-[10px] leading-relaxed text-muted-foreground">
              Backups include habits, completions, and goals. Older backups
              without a goals field import with zero goals.
            </p>
          </div>

          <div className="rounded-2xl border border-destructive/25 bg-destructive/[0.06] p-4 shadow-sm sm:p-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-destructive">
              <AlertTriangle className="h-4 w-4" />
              Danger zone
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Permanently delete every habit, completion, and goal stored in
              this browser. This cannot be undone.
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="mt-4 h-8 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete all data
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete everything?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes all habits, completions, and goals from the
                    database. Type "DELETE ALL DATA" below to confirm.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Input
                  value={deleteConfirmation}
                  onChange={(event) =>
                    setDeleteConfirmation(event.target.value)
                  }
                  placeholder="DELETE ALL DATA"
                  className="mt-1"
                />
                <AlertDialogFooter>
                  <AlertDialogCancel
                    onClick={() => setDeleteConfirmation("")}
                  >
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => void handleDeleteAll()}
                    disabled={deleteConfirmation !== "DELETE ALL DATA"}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SettingsSection;

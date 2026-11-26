import React, { useMemo, useState } from "react";
import { addDays, startOfWeek } from "date-fns";
import { CalendarDays } from "lucide-react";
import { useHabitStore } from "../../stores/habitStore";
import {
  formatLocalDate,
  getToday,
  parseLocalDate,
  toLocalDateString,
} from "../../utils/dateUtils";
import {
  DayStats,
  getActiveHabits,
  getDayStats,
  summarizeDailyStats,
} from "../../utils/analyticsUtils";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

const getCellClass = (stats: DayStats | undefined): string => {
  if (!stats?.hasData) return "border border-border/50 bg-transparent";
  if (stats.percent === 0) return "bg-secondary";
  if (stats.percent < 25) return "bg-emerald-500/20";
  if (stats.percent < 50) return "bg-emerald-500/40";
  if (stats.percent < 75) return "bg-emerald-500/60";
  if (stats.percent < 100) return "bg-emerald-500/80";
  return "bg-emerald-500";
};

const ConsistencyHeatmap: React.FC = () => {
  const { habits, completions } = useHabitStore();
  const [habitId, setHabitId] = useState("all");
  const today = getToday();
  const activeHabits = useMemo(() => getActiveHabits(habits), [habits]);

  const weeks = useMemo(() => {
    const currentWeekStart = startOfWeek(parseLocalDate(today), {
      weekStartsOn: 1,
    });
    const firstWeekStart = addDays(currentWeekStart, -51 * 7);
    return Array.from({ length: 52 }, (_, weekIndex) =>
      Array.from({ length: 7 }, (_, dayIndex) => {
        const date = addDays(firstWeekStart, weekIndex * 7 + dayIndex);
        const dateString = toLocalDateString(date);
        return { date: dateString, isFuture: dateString > today };
      })
    );
  }, [today]);

  const statsByDate = useMemo(() => {
    const map = new Map<string, DayStats>();
    const filterId = habitId === "all" ? undefined : habitId;
    for (const week of weeks) {
      for (const day of week) {
        if (day.isFuture) continue;
        map.set(
          day.date,
          getDayStats(habits, completions, day.date, filterId)
        );
      }
    }
    return map;
  }, [weeks, habits, completions, habitId]);

  const summary = useMemo(
    () =>
      summarizeDailyStats(
        weeks
          .flat()
          .filter((day) => !day.isFuture)
          .map((day) => statsByDate.get(day.date))
          .filter((stats): stats is DayStats => Boolean(stats))
      ),
    [weeks, statsByDate]
  );

  const monthLabels = useMemo(() => {
    const labels: { week: number; label: string }[] = [];
    let lastLabeledMonth = -1;
    let lastLabelWeek = -10;

    weeks.forEach((week, index) => {
      const firstDate = parseLocalDate(week[0].date);
      const month = firstDate.getMonth();
      if (month !== lastLabeledMonth && index - lastLabelWeek >= 3) {
        labels.push({
          week: index,
          label: formatLocalDate(
            week[0].date,
            month === 0 ? "MMM yy" : "MMM"
          ),
        });
        lastLabeledMonth = month;
        lastLabelWeek = index;
      }
    });

    return labels;
  }, [weeks]);

  const hasCompletions = summary.totalCompleted > 0;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            Consistency heatmap
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            The last 52 weeks. Each square is one day.
          </p>
        </div>
        <Select value={habitId} onValueChange={setHabitId}>
          <SelectTrigger className="h-8 w-full text-xs sm:w-[180px]">
            <SelectValue placeholder="All habits" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All habits</SelectItem>
            {activeHabits.map((habit) => (
              <SelectItem key={habit.id} value={habit.id}>
                {habit.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {activeHabits.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No habits to map yet
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Create a habit and check it off for a few days to build the
            heatmap.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 flex gap-2">
            <div className="flex w-7 shrink-0 flex-col gap-[3px] pt-[18px]">
              {DAY_LABELS.map((label, index) => (
                <div
                  key={index}
                  className="flex h-3 items-center text-[9px] text-muted-foreground"
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="min-w-0 flex-1 overflow-x-auto pb-1">
              <div className="min-w-max">
                <div className="mb-1 flex gap-[3px]">
                  {weeks.map((week, index) => {
                    const label = monthLabels.find(
                      (item) => item.week === index
                    );
                    return (
                      <div key={week[0].date} className="relative h-4 w-3">
                        {label && (
                          <span className="absolute left-0 top-0 whitespace-nowrap text-[9px] text-muted-foreground">
                            {label.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-[3px]">
                  {weeks.map((week) => (
                    <div key={week[0].date} className="flex flex-col gap-[3px]">
                      {week.map((day) => {
                        const stats = statsByDate.get(day.date);
                        return (
                          <div
                            key={day.date}
                            title={
                              day.isFuture
                                ? undefined
                                : stats?.hasData
                                  ? `${formatLocalDate(day.date, "MMM d, yyyy")}: ${stats.completed}/${stats.active} (${stats.percent}%)`
                                  : `${formatLocalDate(day.date, "MMM d, yyyy")}: no habits scheduled`
                            }
                            className={cn(
                              "h-3 w-3 rounded-[2px]",
                              day.isFuture
                                ? "bg-transparent"
                                : getCellClass(stats)
                            )}
                          />
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center gap-4 text-[11px]">
              <div>
                <span className="font-semibold tabular-nums text-foreground">
                  {summary.totalCompleted}
                </span>{" "}
                <span className="text-muted-foreground">completions</span>
              </div>
              <div>
                <span className="font-semibold tabular-nums text-foreground">
                  {summary.activeDays}
                </span>{" "}
                <span className="text-muted-foreground">scheduled days</span>
              </div>
              <div>
                <span className="font-semibold tabular-nums text-foreground">
                  {summary.averagePercent}%
                </span>{" "}
                <span className="text-muted-foreground">average</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground">
              <span>Less</span>
              <span className="h-2.5 w-2.5 rounded-[2px] border border-border/60" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-secondary" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/20" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/40" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/60" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500/80" />
              <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" />
              <span>More</span>
            </div>
          </div>

          {!hasCompletions && (
            <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
              No completions in this window yet. The grid will fill in as you
              check habits off.
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default ConsistencyHeatmap;

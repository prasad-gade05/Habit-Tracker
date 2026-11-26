import React, { useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import { useHabitStore } from "../../stores/habitStore";
import {
  addLocalDays,
  formatLocalDate,
  getToday,
} from "../../utils/dateUtils";
import {
  getDailyStats,
  summarizeDailyStats,
} from "../../utils/analyticsUtils";
import { cn } from "@/lib/utils";

const RANGES = [
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
];

const TrendChart: React.FC = () => {
  const { habits, completions } = useHabitStore();
  const [range, setRange] = useState(RANGES[1]);
  const today = getToday();

  const { days, summary } = useMemo(() => {
    const startDate = addLocalDays(today, -(range.days - 1));
    const daily = getDailyStats(habits, completions, startDate, today);
    return { days: daily, summary: summarizeDailyStats(daily) };
  }, [habits, completions, range.days, today]);

  const hasScheduledDays = summary.activeDays > 0;
  const hasCompletions = summary.totalCompleted > 0;
  const midpoint = days[Math.floor(days.length / 2)];

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
            Completion trend
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Daily completion rate across habits scheduled that day.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-secondary p-1">
          {RANGES.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setRange(item)}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                range.label === item.label
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {!hasScheduledDays ? (
        <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-12 text-center">
          <p className="text-sm font-medium text-foreground">
            No habits were scheduled in this range
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Add a habit or pick a longer range to see a trend.
          </p>
        </div>
      ) : (
        <>
          <div className="relative mt-5 h-40">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {[100, 75, 50, 25, 0].map((value) => (
                <div
                  key={value}
                  className="flex items-center gap-2 border-t border-border/60"
                >
                  <span className="w-7 shrink-0 -translate-y-1.5 text-right text-[9px] tabular-nums text-muted-foreground">
                    {value}
                  </span>
                </div>
              ))}
            </div>
            <div
              className={cn(
                "absolute inset-y-0 left-9 right-0 flex items-end",
                range.days <= 30 ? "gap-1" : "gap-px"
              )}
            >
              {days.map((day) => (
                <div
                  key={day.date}
                  className="group relative flex h-full flex-1 items-end"
                  title={`${formatLocalDate(day.date, "MMM d, yyyy")}: ${
                    day.hasData
                      ? `${day.completed}/${day.active} completed (${day.percent}%)`
                      : "no habits scheduled"
                  }`}
                >
                  <div
                    className={cn(
                      "w-full rounded-t-[2px] transition-all duration-300",
                      !day.hasData
                        ? "bg-secondary/50"
                        : day.percent === 100
                          ? "bg-emerald-500"
                          : day.percent > 0
                            ? "bg-emerald-500/60"
                            : "bg-secondary"
                    )}
                    style={{
                      height: day.hasData
                        ? `${Math.max(day.percent, 2)}%`
                        : "2px",
                    }}
                  />
                </div>
              ))}
            </div>
            {summary.averagePercent > 0 && (
              <div
                className="pointer-events-none absolute left-9 right-0 border-t border-dashed border-foreground/25"
                style={{ bottom: `${summary.averagePercent}%` }}
              >
                <span className="absolute -top-2 right-0 rounded bg-card px-1 text-[9px] tabular-nums text-muted-foreground">
                  avg {summary.averagePercent}%
                </span>
              </div>
            )}
          </div>

          <div className="mt-2 flex justify-between pl-9 text-[10px] text-muted-foreground">
            <span>{formatLocalDate(days[0].date, "MMM d")}</span>
            <span>{midpoint ? formatLocalDate(midpoint.date, "MMM d") : ""}</span>
            <span>{formatLocalDate(today, "MMM d")}</span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-border pt-3">
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Avg rate
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {summary.averagePercent}%
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Best day
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {hasCompletions && summary.bestDay
                  ? `${summary.bestDay.percent}%`
                  : "—"}
              </p>
              {hasCompletions && summary.bestDay && (
                <p className="text-[10px] text-muted-foreground">
                  {formatLocalDate(summary.bestDay.date, "MMM d")}
                </p>
              )}
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Completed
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {summary.totalCompleted}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {summary.activeDays} days tracked
              </p>
            </div>
          </div>

          {!hasCompletions && (
            <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
              No completions in this range yet. Check off a habit to start the
              trend.
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default TrendChart;

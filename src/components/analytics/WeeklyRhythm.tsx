import React, { useMemo } from "react";
import { CalendarClock } from "lucide-react";
import { useHabitStore } from "../../stores/habitStore";
import { getToday } from "../../utils/dateUtils";
import { getWeeklyRhythm } from "../../utils/analyticsUtils";
import { cn } from "@/lib/utils";

const WeeklyRhythm: React.FC = () => {
  const { habits, completions } = useHabitStore();
  const today = getToday();
  const rhythm = useMemo(
    () => getWeeklyRhythm(habits, completions, 30, today),
    [habits, completions, today]
  );

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <CalendarClock className="h-4 w-4 text-muted-foreground" />
            Weekly rhythm
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Average completion by weekday over the last 30 days.
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] tabular-nums text-muted-foreground">
          {rhythm.trackedDays} days
        </span>
      </div>

      {rhythm.trackedDays === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-border px-4 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            Not enough scheduled days yet
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs text-muted-foreground">
            Once habits have a few scheduled days, their weekday pattern will
            appear here.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-5 space-y-2.5">
            {rhythm.days.map((day) => (
              <div key={day.day} className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "w-8 text-[11px] font-medium",
                    day.hasData ? "text-foreground" : "text-muted-foreground/50"
                  )}
                >
                  {day.shortLabel}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      day.percent >= 75
                        ? "bg-emerald-500"
                        : day.percent >= 40
                          ? "bg-amber-500"
                          : "bg-rose-400"
                    )}
                    style={{
                      width: day.hasData
                        ? `${Math.max(day.percent, 3)}%`
                        : "0%",
                    }}
                  />
                </div>
                <span
                  className={cn(
                    "w-8 text-right text-[11px] tabular-nums",
                    day.hasData
                      ? "text-foreground"
                      : "text-muted-foreground/50"
                  )}
                >
                  {day.hasData ? `${day.percent}%` : "—"}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 border-t border-border pt-3">
            <div className="rounded-xl bg-emerald-500/10 p-3">
              <p className="text-[10px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                Best day
              </p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {rhythm.bestDay ? rhythm.bestDay.label : "—"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {rhythm.bestDay ? `${rhythm.bestDay.percent}% average` : ""}
              </p>
            </div>
            <div className="rounded-xl bg-rose-500/10 p-3">
              <p className="text-[10px] uppercase tracking-wide text-rose-600 dark:text-rose-400">
                Needs attention
              </p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {rhythm.quietestDay ? rhythm.quietestDay.label : "—"}
              </p>
              <p className="text-[10px] text-muted-foreground">
                {rhythm.quietestDay
                  ? `${rhythm.quietestDay.percent}% average`
                  : ""}
              </p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
            <div className="flex items-center justify-between rounded-lg border border-border px-2.5 py-1.5">
              <span className="text-muted-foreground">Weekdays</span>
              <span className="font-semibold tabular-nums text-foreground">
                {rhythm.weekdayAverage === null
                  ? "—"
                  : `${rhythm.weekdayAverage}%`}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-2.5 py-1.5">
              <span className="text-muted-foreground">Weekends</span>
              <span className="font-semibold tabular-nums text-foreground">
                {rhythm.weekendAverage === null
                  ? "—"
                  : `${rhythm.weekendAverage}%`}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default WeeklyRhythm;

import React, { useEffect, useMemo, useState } from "react";
import {
  addDays,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { ChevronLeft, ChevronRight, CalendarCheck } from "lucide-react";
import { useHabitStore } from "../../stores/habitStore";
import {
  formatLocalDate,
  getToday,
  parseLocalDate,
  toLocalDateString,
} from "../../utils/dateUtils";
import { getDayStats } from "../../utils/analyticsUtils";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface OverviewCalendarProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const OverviewCalendar: React.FC<OverviewCalendarProps> = ({
  selectedDate,
  onSelectDate,
}) => {
  const { habits, completions } = useHabitStore();
  const today = getToday();
  const [viewMonth, setViewMonth] = useState(() =>
    startOfMonth(parseLocalDate(selectedDate))
  );

  useEffect(() => {
    setViewMonth(startOfMonth(parseLocalDate(selectedDate)));
  }, [selectedDate]);

  const gridDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(viewMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(viewMonth), { weekStartsOn: 1 });
    const days = eachDayOfInterval({ start, end });
    while (days.length < 42) {
      days.push(addDays(days[days.length - 1], 1));
    }
    return days;
  }, [viewMonth]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(parseLocalDate(selectedDate), {
      weekStartsOn: 1,
    });
    return eachDayOfInterval({ start, end: addDays(start, 6) });
  }, [selectedDate]);

  const selectedStats = getDayStats(habits, completions, selectedDate);

  const changeMonth = (offset: number) => {
    setViewMonth(
      new Date(viewMonth.getFullYear(), viewMonth.getMonth() + offset, 1)
    );
  };

  const jumpToToday = () => {
    onSelectDate(today);
    setViewMonth(startOfMonth(parseLocalDate(today)));
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <CalendarCheck className="h-4 w-4 text-muted-foreground" />
            Calendar
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Pick a day to review or edit
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-full px-3 text-xs"
          onClick={jumpToToday}
        >
          Today
        </Button>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <p className="text-sm font-semibold text-foreground">
          {format(viewMonth, "MMMM yyyy")}
        </p>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-1 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
          >
            {day.slice(0, 1)}
            <span className="hidden sm:inline">{day.slice(1)}</span>
          </div>
        ))}

        {gridDays.map((day) => {
          const date = toLocalDateString(day);
          const inMonth = day.getMonth() === viewMonth.getMonth();
          const isSelected = date === selectedDate;
          const isToday = date === today;
          const isFuture = date > today;
          const stats = getDayStats(habits, completions, date);
          const isComplete = stats.hasData && stats.percent === 100;

          return (
            <button
              key={date}
              type="button"
              disabled={isFuture}
              onClick={() => onSelectDate(date)}
              title={
                stats.hasData
                  ? `${formatLocalDate(date, "MMM d")}: ${stats.completed}/${stats.active} completed`
                  : `${formatLocalDate(date, "MMM d")}: no habits scheduled`
              }
              aria-label={formatLocalDate(date, "EEEE, MMMM d, yyyy")}
              aria-pressed={isSelected}
              className={cn(
                "group relative flex h-9 flex-col items-center justify-center rounded-lg text-xs transition-colors",
                !inMonth && "text-muted-foreground/40",
                inMonth && !isSelected && "text-foreground",
                !isSelected && !isFuture && "hover:bg-secondary",
                isSelected &&
                  "bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/20",
                !isSelected &&
                  isToday &&
                  "font-semibold text-primary ring-1 ring-inset ring-primary/40",
                isFuture && "cursor-not-allowed opacity-35"
              )}
            >
              <span className="leading-none">{day.getDate()}</span>
              <span
                className={cn(
                  "mt-1 h-[3px] w-4 overflow-hidden rounded-full",
                  isSelected ? "bg-primary-foreground/30" : "bg-secondary"
                )}
              >
                {stats.hasData && (
                  <span
                    className={cn(
                      "block h-full rounded-full",
                      isSelected ? "bg-primary-foreground" : "bg-emerald-500",
                      !isComplete && "opacity-80"
                    )}
                    style={{ width: `${Math.max(stats.percent, 8)}%` }}
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            This week
          </p>
          <p className="text-[11px] text-muted-foreground">
            {selectedStats.hasData
              ? `${selectedStats.completed}/${selectedStats.active} selected`
              : "No habits selected day"}
          </p>
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {weekDays.map((day) => {
            const date = toLocalDateString(day);
            const isSelected = date === selectedDate;
            const isToday = date === today;
            const isFuture = date > today;
            const stats = getDayStats(habits, completions, date);

            return (
              <button
                key={date}
                type="button"
                disabled={isFuture}
                onClick={() => onSelectDate(date)}
                aria-label={formatLocalDate(date, "EEEE, MMMM d, yyyy")}
                aria-pressed={isSelected}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-xs transition-colors",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-secondary",
                  isToday && !isSelected && "text-primary",
                  isFuture && "cursor-not-allowed opacity-35"
                )}
              >
                <span className="text-[10px] uppercase">
                  {format(day, "EEEEE")}
                </span>
                <span
                  className={cn(
                    "text-sm font-semibold tabular-nums",
                    isToday && !isSelected && "underline underline-offset-2"
                  )}
                >
                  {day.getDate()}
                </span>
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    !stats.hasData
                      ? "bg-transparent"
                      : isSelected
                        ? "bg-primary-foreground"
                        : stats.percent === 100
                          ? "bg-emerald-500"
                          : stats.percent > 0
                            ? "bg-amber-500"
                            : "bg-muted-foreground/30"
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default OverviewCalendar;

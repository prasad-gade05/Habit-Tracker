import React, { useMemo } from "react";
import { Link2 } from "lucide-react";
import { useHabitStore } from "../../stores/habitStore";
import { getToday } from "../../utils/dateUtils";
import {
  getHabitPairings,
  getPairingLabel,
} from "../../utils/analyticsUtils";
import { cn } from "@/lib/utils";

const PairingsStrip: React.FC = () => {
  const { habits, completions } = useHabitStore();
  const today = getToday();
  const pairings = useMemo(
    () => getHabitPairings(habits, completions, 60, today),
    [habits, completions, today]
  );

  if (pairings.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <Link2 className="h-4 w-4 text-muted-foreground" />
            Habit pairings
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Habits completed together over the last 60 days.
          </p>
        </div>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
          Top {pairings.length}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {pairings.map((pairing) => {
          const tone =
            pairing.rate >= 70
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : pairing.rate >= 40
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                : "bg-rose-500/10 text-rose-600 dark:text-rose-400";
          return (
            <div
              key={`${pairing.habitA.id}-${pairing.habitB.id}`}
              className="rounded-xl border border-border p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center">
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-2 ring-card"
                    style={{
                      backgroundColor:
                        pairing.habitA.color || "#3B82F6",
                    }}
                  />
                  <span
                    className="-ml-1 h-2.5 w-2.5 rounded-full ring-2 ring-card"
                    style={{
                      backgroundColor:
                        pairing.habitB.color || "#3B82F6",
                    }}
                  />
                </div>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    tone
                  )}
                >
                  {pairing.rate}%
                </span>
              </div>
              <p className="mt-2 truncate text-xs font-semibold text-foreground">
                {pairing.habitA.name} + {pairing.habitB.name}
              </p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {getPairingLabel(pairing.rate)} • {pairing.togetherDays} of{" "}
                {pairing.sharedDays} shared days
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PairingsStrip;

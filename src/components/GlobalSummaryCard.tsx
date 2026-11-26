import React from "react";
import { Activity, Award, CheckCircle2, TrendingUp } from "lucide-react";

interface GlobalSummaryCardProps {
  label: string;
  value: string | number;
  hint?: string;
  type?: "activeHabits" | "completedToday" | "completionRate" | "perfectDays";
}

const styles = {
  activeHabits: {
    icon: Activity,
    iconClass: "bg-sky-500/10 text-sky-500",
  },
  completedToday: {
    icon: CheckCircle2,
    iconClass: "bg-emerald-500/10 text-emerald-500",
  },
  completionRate: {
    icon: TrendingUp,
    iconClass: "bg-amber-500/10 text-amber-500",
  },
  perfectDays: {
    icon: Award,
    iconClass: "bg-violet-500/10 text-violet-500",
  },
} as const;

const GlobalSummaryCard: React.FC<GlobalSummaryCardProps> = ({
  label,
  value,
  hint,
  type = "activeHabits",
}) => {
  const { icon: Icon, iconClass } = styles[type];

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-border/80 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
            {value}
          </p>
          {hint && (
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
          )}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconClass}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
};

export default GlobalSummaryCard;

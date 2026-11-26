import React from "react";
import { useHabitStore } from "../stores/habitStore";
import GlobalSummaryCard from "./GlobalSummaryCard";
import { getToday } from "../utils/dateUtils";

const GlobalSummaryHeader: React.FC = () => {
  const {
    getActiveHabitsCount,
    getCompletedTodayCount,
    getCompletionRate,
    getPerfectDaysCount,
  } = useHabitStore();

  const today = getToday();
  const activeHabits = getActiveHabitsCount(today);
  const completedToday = getCompletedTodayCount(today);
  const completionRate = getCompletionRate(today);
  const perfectDays = getPerfectDaysCount();

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      <GlobalSummaryCard
        label="Active Habits"
        value={activeHabits}
        hint="due today"
        type="activeHabits"
      />
      <GlobalSummaryCard
        label="Completed Today"
        value={`${completedToday}/${activeHabits}`}
        hint={activeHabits > 0 ? "habits checked off" : "nothing due yet"}
        type="completedToday"
      />
      <GlobalSummaryCard
        label="Completion Rate"
        value={`${completionRate}%`}
        hint="of today's habits"
        type="completionRate"
      />
      <GlobalSummaryCard
        label="Perfect Days"
        value={perfectDays}
        hint="all habits completed"
        type="perfectDays"
      />
    </div>
  );
};

export default GlobalSummaryHeader;

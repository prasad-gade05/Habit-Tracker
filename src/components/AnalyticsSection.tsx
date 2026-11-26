import React from "react";
import SectionHeader from "./SectionHeader";
import TrendChart from "./analytics/TrendChart";
import WeeklyRhythm from "./analytics/WeeklyRhythm";
import HabitMatrix from "./analytics/HabitMatrix";
import ConsistencyHeatmap from "./analytics/ConsistencyHeatmap";
import PairingsStrip from "./analytics/PairingsStrip";

const AnalyticsSection: React.FC = () => {
  return (
    <section id="analytics" className="scroll-mt-24">
      <SectionHeader
        eyebrow="Analytics"
        title="Patterns, not guesswork"
        description="See how consistency moves over time, which weekdays need help, and which habits tend to happen together."
      />
      <div className="space-y-4">
        <TrendChart />
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <WeeklyRhythm />
          <HabitMatrix />
        </div>
        <ConsistencyHeatmap />
        <PairingsStrip />
      </div>
    </section>
  );
};

export default AnalyticsSection;

import React, { useState } from "react";
import SectionHeader from "./SectionHeader";
import GlobalSummaryHeader from "./GlobalSummaryHeader";
import OverviewCalendar from "./overview/OverviewCalendar";
import OverviewHabits from "./overview/OverviewHabits";
import { getToday } from "../utils/dateUtils";

const OverviewSection: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState(getToday());

  return (
    <section id="overview" className="scroll-mt-24">
      <SectionHeader
        eyebrow="Overview"
        title="Your day, at a glance"
        description="Check in on today, revisit a past day, and keep the streak moving. Every toggle is saved locally."
      />
      <GlobalSummaryHeader />
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)] xl:grid-cols-[390px_minmax(0,1fr)]">
        <OverviewCalendar
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
        <OverviewHabits
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      </div>
    </section>
  );
};

export default OverviewSection;

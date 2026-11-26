import React, { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Flame,
  LayoutDashboard,
  Loader2,
  Settings,
  Target,
} from "lucide-react";
import { useHabitStore } from "./stores/habitStore";
import { formatLocalDate, getToday } from "./utils/dateUtils";
import { cn } from "@/lib/utils";
import OverviewSection from "./components/OverviewSection";
import GoalsSection from "./components/GoalsSection";
import AnalyticsSection from "./components/AnalyticsSection";
import SettingsSection from "./components/SettingsSection";

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "goals", label: "Goals", icon: Target },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

const SinglePageApp: React.FC = () => {
  const { fetchAllData, loading, error, habits, goals } = useHabitStore();
  const [activeSection, setActiveSection] = useState("overview");
  const navRef = useRef<HTMLElement>(null);
  const today = getToday();

  useEffect(() => {
    void fetchAllData();
  }, [fetchAllData]);

  useEffect(() => {
    const updateActiveSection = () => {
      const navHeight = navRef.current?.offsetHeight ?? 56;
      const marker = navHeight + 32;
      let current = SECTIONS[0].id;

      for (const section of SECTIONS) {
        const element = document.getElementById(section.id);
        if (!element) continue;
        if (element.getBoundingClientRect().top <= marker) {
          current = section.id;
        }
      }

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 8;
      if (nearBottom) current = SECTIONS[SECTIONS.length - 1].id;
      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  useEffect(() => {
    if (loading) return;
    const hash = window.location.hash.replace("#", "");
    if (!SECTIONS.some((section) => section.id === hash)) return;
    requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView();
    });
  }, [loading]);

  const goToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    window.history.replaceState(null, "", `#${id}`);
  };

  if (loading && habits.length === 0 && goals.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          Loading your habits...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto max-w-6xl px-4 pb-7 pt-8 sm:px-6 sm:pb-9 sm:pt-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Local-first habit tracking
            </div>
            <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Build the day, one check at a time.
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Your habits, goals, and history stay in this browser. No account,
              no sync, no noise.
            </p>
          </div>
          <div className="flex w-fit items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Today
              </p>
              <p className="text-sm font-semibold text-foreground">
                {formatLocalDate(today, "EEEE, MMMM d")}
              </p>
            </div>
          </div>
        </div>
      </header>

      <nav
        ref={navRef}
        className="sticky top-0 z-40 border-y border-border/70 bg-background/80 backdrop-blur-xl"
        aria-label="Sections"
      >
        <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2.5 no-scrollbar sm:px-6">
          <div className="mr-3 hidden shrink-0 items-center gap-2 pr-3 md:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Flame className="h-3.5 w-3.5" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-foreground">
              Habit Tracker
            </span>
          </div>

          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const active = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => goToSection(section.id)}
                aria-current={active ? "true" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {section.label}
              </button>
            );
          })}

          <span className="ml-auto hidden shrink-0 pl-4 text-[11px] text-muted-foreground lg:block">
            Saved locally
          </span>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
        {error && (
          <div className="mb-6 rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <OverviewSection />

        <div className="mt-14 border-t border-border/60 pt-10">
          <GoalsSection />
        </div>

        <div className="mt-14 border-t border-border/60 pt-10">
          <AnalyticsSection />
        </div>

        <div className="mt-14 border-t border-border/60 pt-10">
          <SettingsSection />
        </div>

        <footer className="mt-14 flex flex-col items-center justify-between gap-2 border-t border-border/60 pt-6 text-[11px] text-muted-foreground sm:flex-row">
          <span>Stored locally in IndexedDB. Export a backup regularly.</span>
          <span>Habit Tracker</span>
        </footer>
      </main>
    </div>
  );
};

export default SinglePageApp;

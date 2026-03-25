"use client";

/**
 * /timetable — Main SmartTimetable Dashboard
 * -------------------------------------------
 * 1. Fetches seed data (teachers, classrooms, student groups) from GET /api/schedule
 * 2. Triggers the scheduling algorithm via POST /api/schedule
 * 3. Renders the TimetableGrid + StatsBar + group filter + dark-mode toggle
 */
import { useEffect, useState } from "react";
import { TimetableGrid } from "@/components/TimetableGrid";
import { StatsBar } from "@/components/StatsBar";
import { ThemeToggle } from "@/components/ThemeToggle";
import type { ScheduledLesson } from "@/lib/scheduler";
import type { TeacherInfo, ClassroomInfo } from "@/components/TimetableGrid";

interface StudentGroup {
  id: number;
  grade: number;
  section: string;
}

interface ScheduleResult {
  success: boolean;
  scheduled: ScheduledLesson[];
  gapCount: number;
  violations: string[];
  stats: {
    totalLessons: number;
    totalGaps: number;
    unplacedSubjects: number;
  };
}

interface SeedData {
  teachers: TeacherInfo[];
  classrooms: ClassroomInfo[];
  studentGroups: StudentGroup[];
}

export default function TimetablePage() {
  const [seed, setSeed] = useState<SeedData | null>(null);
  const [result, setResult] = useState<ScheduleResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [filterGroupId, setFilterGroupId] = useState<number | undefined>();
  const [error, setError] = useState<string | null>(null);

  // Load seed data on mount
  useEffect(() => {
    fetch("/api/schedule")
      .then((r) => r.json())
      .then((data: SeedData) => setSeed(data))
      .catch(() => setError("Failed to load seed data."));
  }, []);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/schedule", { method: "POST" });
      const data: ScheduleResult = await res.json();
      setResult(data);
    } catch {
      setError("Failed to generate schedule. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* ── Top navigation bar ── */}
      <header className="sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl">📅</span>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-indigo-600 dark:text-indigo-400 truncate">
                SmartTimetable
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                School Timetable Management System
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            <button
              onClick={generate}
              disabled={loading}
              className="
                px-4 py-2 rounded-full text-sm font-semibold
                bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400
                text-white transition-colors duration-200
                flex items-center gap-2
              "
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  Generating…
                </>
              ) : (
                <>⚡ Generate Schedule</>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className="mx-auto max-w-screen-xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Error banner */}
        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950 border border-red-300 dark:border-red-700 p-4 text-red-700 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Stats */}
        {result && (
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
              Schedule Summary
            </h2>
            <StatsBar
              totalLessons={result.stats.totalLessons}
              totalGaps={result.stats.totalGaps}
              unplacedSubjects={result.stats.unplacedSubjects}
              violations={result.violations}
            />
          </section>
        )}

        {/* Group filter */}
        {seed && result && (
          <section className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              Filter by group:
            </span>
            <GroupPill
              label="All Groups"
              active={filterGroupId === undefined}
              onClick={() => setFilterGroupId(undefined)}
            />
            {seed.studentGroups.map((g) => (
              <GroupPill
                key={g.id}
                label={`Grade ${g.grade}–${g.section}`}
                active={filterGroupId === g.id}
                onClick={() =>
                  setFilterGroupId(filterGroupId === g.id ? undefined : g.id)
                }
              />
            ))}
          </section>
        )}

        {/* Timetable grid */}
        {result && seed ? (
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
              Weekly Timetable
              {filterGroupId &&
                seed.studentGroups.find((g) => g.id === filterGroupId) && (
                  <span className="ml-2 normal-case font-normal text-indigo-500">
                    — Grade{" "}
                    {seed.studentGroups.find((g) => g.id === filterGroupId)?.grade}
                    {"-"}
                    {seed.studentGroups.find((g) => g.id === filterGroupId)?.section}
                  </span>
                )}
            </h2>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-4">
              Drag and drop lesson cards to rearrange them.
            </p>
            <TimetableGrid
              lessons={result.scheduled}
              teachers={seed.teachers}
              classrooms={seed.classrooms}
              filterGroupId={filterGroupId}
            />
          </section>
        ) : !result ? (
          <EmptyState onGenerate={generate} loading={loading} />
        ) : null}

        {/* Legend */}
        {result && seed && (
          <section>
            <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
              Subject Legend
            </h2>
            <SubjectLegend lessons={result.scheduled} />
          </section>
        )}

        {/* Info cards */}
        <InfoCards />
      </main>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function GroupPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        px-3 py-1.5 rounded-full text-sm font-medium transition-colors duration-150
        ${
          active
            ? "bg-indigo-600 text-white"
            : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600"
        }
      `}
    >
      {label}
    </button>
  );
}

function EmptyState({
  onGenerate,
  loading,
}: {
  onGenerate: () => void;
  loading: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-6 text-center">
      <div className="text-7xl">📋</div>
      <div>
        <h3 className="text-xl font-bold text-slate-700 dark:text-slate-200">
          No schedule yet
        </h3>
        <p className="mt-2 text-slate-500 dark:text-slate-400 max-w-sm">
          Click <strong>Generate Schedule</strong> to run the algorithm and populate
          the weekly timetable.
        </p>
      </div>
      <button
        onClick={onGenerate}
        disabled={loading}
        className="
          px-6 py-3 rounded-full font-semibold
          bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-400
          text-white transition-colors duration-200
        "
      >
        {loading ? "Generating…" : "⚡ Generate Schedule"}
      </button>
    </div>
  );
}

const COLOUR_MAP: Record<string, string> = {
  Mathematics: "bg-blue-400",
  Physics: "bg-purple-400",
  English: "bg-green-400",
  History: "bg-yellow-400",
  Chemistry: "bg-red-400",
  Biology: "bg-teal-400",
};

function SubjectLegend({ lessons }: { lessons: ScheduledLesson[] }) {
  const subjects = [...new Set(lessons.map((l) => l.subjectTitle))].sort();
  return (
    <div className="flex flex-wrap gap-3">
      {subjects.map((s) => (
        <div key={s} className="flex items-center gap-2">
          <span className={`inline-block w-3 h-3 rounded-full ${COLOUR_MAP[s] ?? "bg-orange-400"}`} />
          <span className="text-sm text-slate-700 dark:text-slate-300">{s}</span>
        </div>
      ))}
    </div>
  );
}

function InfoCards() {
  const cards = [
    {
      icon: "🧑‍🏫",
      title: "Teacher Conflict-Free",
      desc: "No teacher is assigned to two classrooms at the same time.",
    },
    {
      icon: "🏫",
      title: "Classroom Optimised",
      desc: "Each room hosts at most one group per time slot.",
    },
    {
      icon: "📉",
      title: "Minimal Gaps",
      desc: "The algorithm minimises free periods sandwiched between lessons.",
    },
    {
      icon: "📱",
      title: "Mobile-Friendly",
      desc: "Students can check their timetable on any device.",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div
          key={c.title}
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-5 shadow-sm"
        >
          <div className="text-3xl mb-3">{c.icon}</div>
          <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">
            {c.title}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{c.desc}</p>
        </div>
      ))}
    </section>
  );
}

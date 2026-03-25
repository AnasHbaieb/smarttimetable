/**
 * StatsBar
 * --------
 * Displays key scheduling statistics in a horizontal strip of cards.
 */

interface Props {
  totalLessons: number;
  totalGaps: number;
  unplacedSubjects: number;
  violations: string[];
}

export function StatsBar({
  totalLessons,
  totalGaps,
  unplacedSubjects,
  violations,
}: Props) {
  const hasIssues = unplacedSubjects > 0 || violations.length > 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <StatCard
        label="Lessons Placed"
        value={totalLessons}
        colour="text-emerald-600 dark:text-emerald-400"
      />
      <StatCard
        label="Student Gaps"
        value={totalGaps}
        colour={
          totalGaps === 0
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-amber-600 dark:text-amber-400"
        }
      />
      <StatCard
        label="Unplaced Subjects"
        value={unplacedSubjects}
        colour={
          unplacedSubjects === 0
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-red-600 dark:text-red-400"
        }
      />
      <StatCard
        label="Conflicts"
        value={violations.length}
        colour={
          violations.length === 0
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-red-600 dark:text-red-400"
        }
      />

      {hasIssues && (
        <div className="col-span-2 sm:col-span-4 rounded-xl border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950 p-4">
          <p className="font-semibold text-red-700 dark:text-red-300 mb-2">
            Scheduling Issues
          </p>
          <ul className="list-disc list-inside space-y-1 text-sm text-red-600 dark:text-red-400">
            {violations.map((v, i) => (
              <li key={i}>{v}</li>
            ))}
            {unplacedSubjects > 0 && (
              <li>{unplacedSubjects} subject(s) could not be placed — insufficient available slots.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  colour,
}: {
  label: string;
  value: number;
  colour: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 flex flex-col gap-1 shadow-sm">
      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide">
        {label}
      </span>
      <span className={`text-3xl font-bold ${colour}`}>{value}</span>
    </div>
  );
}

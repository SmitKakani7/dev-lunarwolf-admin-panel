"use client";

import { getAnalytics } from "@/api/recordedClasses";
import { useLoad } from "@/hooks/useLoad";
import { DataTable } from "@/routes/lunar-arena/components";
import { LoadError, Loading } from "./ui";
import { formatMoney, formatPercent } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";

const STATS = [
  ["total_revenue", "Revenue", formatMoney],
  ["total_purchases", "Purchases"],
  ["total_enrollments", "Enrollments"],
  ["active_enrollments", "Active students"],
  ["completed_students", "Finished the class"],
  ["average_completion_percentage", "Average completion", formatPercent]
];

const COLUMNS = [
  { key: "title", label: "Lesson", render: lesson => lesson.title || lesson.lesson_title },
  { key: "views", label: "Views", align: "right", nowrap: true, render: lesson => lesson.views ?? lesson.total_views ?? 0 },
  { key: "completed", label: "Completed", align: "right", nowrap: true, render: lesson => lesson.completed_count ?? lesson.completions ?? 0 }
];

export default function Analytics({ classId }) {
  const { data, error, reload } = useLoad(classId, () => getAnalytics(classId));
  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <Loading label="Loading analytics" />;
  return (
    <>
      <div className={arena.stats}>
        {STATS.map(([key, label, format = value => Number(value) || 0]) => (
          <div key={key} className={arena.stat}><span className={arena.statLabel}>{label}</span><strong>{format(data[key])}</strong></div>
        ))}
      </div>
      <section className={arena.tablePanel} aria-label="Lessons">
        <DataTable columns={COLUMNS} rows={data.lessons || []} rowKey={lesson => lesson.lesson_id || lesson.id} label="Lesson numbers" empty="No lesson numbers yet." />
      </section>
    </>
  );
}

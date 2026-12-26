"use client";

import { useEffect, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { getStudent, getStudents, setUserAccess } from "@/api/recordedClasses";
import PagePagination from "@/components/pagePagination";
import { useLoad } from "@/hooks/useLoad";
import { ConfirmDialog, DataTable } from "@/routes/lunar-arena/components";
import GiveAccessDialog from "./GiveAccessDialog";
import { Badge, LoadError, Loading } from "./ui";
import { ACCESS_STATUSES, ENROLLMENT_TYPES, formatPercent } from "./model";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

const LIMIT = 20;
const getStatus = student => ACCESS_STATUSES[student.access_status || student.status];

function StudentDialog({ classId, student, onClose }) {
  const { data, error, reload } = useLoad(String(student.user_id), () => getStudent(classId, student.user_id));
  const lessons = data?.lessons || [];
  return (
    <ConfirmDialog title={student.name || student.email} description={student.email} onClose={onClose}>
      {!data && (error ? <LoadError error={error} onRetry={reload} /> : <Loading label="Loading progress" />)}
      {data && lessons.length === 0 && <p className={arena.muted}>No lessons watched yet.</p>}
      {lessons.length > 0 && (
        <dl className={arena.review}>
          {lessons.map((lesson, index) => (
            <div key={lesson.lesson_id || lesson.id || index}>
              <dt>{lesson.title || lesson.lesson_title}</dt>
              <dd>{lesson.is_completed ? "Completed" : formatPercent(lesson.watched_percentage ?? lesson.completion_percentage) + " watched"}</dd>
            </div>
          ))}
        </dl>
      )}
    </ConfirmDialog>
  );
}

export default function Students({ classId }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ search: "", page: 1, limit: LIMIT });
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const { data, error, isLoading, reload } = useLoad(classId + JSON.stringify(filters), () => getStudents(classId, filters));

  useEffect(() => {
    const search = query.trim();
    const timer = setTimeout(() => {
      setFilters(current => (current.search === search ? current : { ...current, search, page: 1 }));
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  async function removeAccess() {
    setBusy(true);
    try {
      await setUserAccess(classId, { user_id: dialog.student.user_id, action: "revoke" });
      toast.success("Access removed");
    } catch (failure) {
      toast.error(failure.message);
    }
    setDialog(null);
    setBusy(false);
    reload();
  }

  const columns = [
    { key: "name", label: "Name", render: student => <>{student.name || "—"}<span className={arena.cellSub}>{student.email}</span></> },
    { key: "type", label: "Type", nowrap: true, render: student => ENROLLMENT_TYPES[student.enrollment_type || student.type] || "—" },
    { key: "status", label: "Access", nowrap: true, render: student => <Badge item={getStatus(student)} /> },
    { key: "completion_percentage", label: "Completed", align: "right", nowrap: true, render: student => formatPercent(student.completion_percentage) },
    { key: "last_lesson", label: "Last lesson", render: student => student.last_lesson?.title || student.last_lesson_title || "—" },
    { key: "actions", label: "Actions", align: "right", nowrap: true, render: student => (
      <div className={arena.actionsEnd}>
        <button type="button" className={arena.secondary} aria-label={"Progress of " + student.email} onClick={() => setDialog({ type: "progress", student })}>Progress</button>
        {getStatus(student) === ACCESS_STATUSES.active && (
          <button type="button" className={arena.danger} aria-label={"Remove access of " + student.email} onClick={() => setDialog({ type: "remove", student })}>Remove access</button>
        )}
      </div>
    ) }
  ];

  return (
    <>
      <section className={arena.tablePanel} aria-label="Students">
        <div className={arena.toolbar}>
          <div className={arena.toolbarSearch}>
            <Search size={15} aria-hidden="true" />
            <input type="search" placeholder="Search students…" aria-label="Search students" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
          <div className={styles.filters}>
            <button type="button" className={arena.primary} onClick={() => setDialog({ type: "give" })}><UserPlus size={16} aria-hidden="true" /> Give access</button>
          </div>
        </div>
        {isLoading && <Loading label="Loading students" />}
        {error && !data && <LoadError error={error} onRetry={reload} />}
        {data && <DataTable columns={columns} rows={data.items} rowKey={student => student.user_id} label="Students" empty={filters.search ? "No students match this search." : "No students yet."} />}
      </section>
      {data && data.total > 0 && (
        <PagePagination currentPage={filters.page} totalPages={data.pages} itemsPerPage={LIMIT} totalItems={data.total}
          onPageChange={page => setFilters(current => ({ ...current, page }))} />
      )}
      {dialog?.type === "progress" && <StudentDialog classId={classId} student={dialog.student} onClose={() => setDialog(null)} />}
      {dialog?.type === "give" && <GiveAccessDialog classId={classId} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); reload(); }} />}
      {dialog?.type === "remove" && (
        <ConfirmDialog title="Remove access?" description={dialog.student.email + " will not be able to watch this class. Money is not refunded."}
          onClose={() => setDialog(null)} onConfirm={removeAccess} confirmLabel="Remove access" danger disabled={busy} />
      )}
    </>
  );
}

"use client";
import React from "react";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { useApiData } from "../hooks/useApiData";
import { CheckIcon } from "../shared/icons";
import Modal from "../shared/Modal";
import { ErrorState, ProgressBar, StateMessage, TableSkeleton } from "../shared/ui";
import { formatDate, formatDuration, formatPercent } from "../utils/format";
import styles from "../styles/admin.module.scss";

/** The API returns one row per lesson; `section` may be a name or an object. */
const getSectionTitle = (section) => (typeof section === "string" ? section : section?.title || "");

function LessonProgress({ row }) {
  const { progress } = row;
  return (
    <li>
      <div className={styles.drawerRow}>
        <span className={styles.itemText}>
          <strong>{row.title}</strong>
          <small>
            {[getSectionTitle(row.section), formatDuration(row.duration_seconds)].filter(Boolean).join(" · ")}
          </small>
        </span>
        <span className={styles.drawerState}>
          {!progress && "Not started"}
          {progress?.is_completed && (
            <>
              <CheckIcon size={14} />
              Completed
            </>
          )}
          {progress && !progress.is_completed && formatPercent(progress.watch_percentage)}
        </span>
      </div>
      {progress && (
        <ProgressBar
          isThin
          value={progress.is_completed ? 100 : progress.watch_percentage}
          label={row.title}
        />
      )}
    </li>
  );
}

export default function StudentDrawer({ classId, student, onClose }) {
  const { data, error, loading, reload } = useApiData(`student-${student.user_id}`, () =>
    adminClassesApi.student(classId, student.user_id),
  );
  const rows = Array.isArray(data) ? data : data?.lessons || [];

  return (
    <Modal isDrawer title={student.name || student.email} onClose={onClose}>
      <dl className={styles.drawerFacts}>
        <div>
          <dt>Email</dt>
          <dd>{student.email}</dd>
        </div>
        <div>
          <dt>Enrolled</dt>
          <dd>{formatDate(student.enrolled_at)}</dd>
        </div>
        <div>
          <dt>Access until</dt>
          <dd>{student.access_expires_at ? formatDate(student.access_expires_at) : "Lifetime access"}</dd>
        </div>
      </dl>
      {loading && <TableSkeleton rows={4} />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {!loading &&
        !error &&
        (rows.length ? (
          <ul className={styles.drawerList}>
            {rows.map((row) => (
              <LessonProgress key={row.lesson_id} row={row} />
            ))}
          </ul>
        ) : (
          <StateMessage title="No lessons yet" />
        ))}
    </Modal>
  );
}

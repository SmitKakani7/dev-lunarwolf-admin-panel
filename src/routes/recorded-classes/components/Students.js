"use client";
import React, { useState } from "react";
import PagePagination from "@/components/pagePagination";
import ConfirmModal from "../shared/ConfirmModal";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { ADMIN_PAGE_SIZE } from "../constants";
import { useApiData } from "../hooks/useApiData";
import { useQueryFilters } from "../hooks/useQueryFilters";
import { DebouncedInput } from "../shared/fields";
import { PlusIcon, UserIcon } from "../shared/icons";
import {
  Badge,
  ErrorState,
  getStatusTone,
  ProgressBar,
  ActionButton,
  StateMessage,
  TableSkeleton,
} from "../shared/ui";
import { formatDate, formatPercent, formatStatus } from "../utils/format";
import { useAdminClass } from "./ClassShell";
import GrantAccessModal from "./GrantAccessModal";
import StudentDrawer from "./StudentDrawer";
import styles from "../styles/admin.module.scss";

function StudentRow({ student, onOpen, onRevoke, onGrant }) {
  const enrollmentTypes = {
    paid: "Paid",
    free: "Free",
    admin_assigned: "Given by admin",
  };
  return (
    <tr>
      <td>
        <button type="button" className={styles.linkButton} onClick={() => onOpen(student)}>
          {student.name || student.email}
        </button>
        <small>{student.email}</small>
      </td>
      <td>
        <Badge tone={getStatusTone(student.access_status)}>{formatStatus(student.access_status)}</Badge>
        <small>
          {enrollmentTypes[student.enrollment_type] || student.enrollment_type}
          {student.access_expires_at && ` · ${formatDate(student.access_expires_at)}`}
        </small>
      </td>
      <td className={styles.progressCell}>
        <ProgressBar value={student.completion_percentage} label="Class progress" />
        <small>{formatPercent(student.completion_percentage)}</small>
      </td>
      <td>
        {student.last_lesson?.title ||
          (typeof student.last_lesson === "string" && student.last_lesson) ||
          "—"}
        {student.last_accessed_at && <small>{formatDate(student.last_accessed_at)}</small>}
      </td>
      <td>
        <div className={styles.rowActions}>
          <ActionButton size="small" variant="secondary" onClick={() => onOpen(student)}>
            Progress
          </ActionButton>
          {student.access_status === "active" ? (
            <ActionButton size="small" variant="danger" onClick={() => onRevoke(student)}>
              Revoke
            </ActionButton>
          ) : (
            <ActionButton size="small" variant="secondary" onClick={() => onGrant(student)}>
              Grant access
            </ActionButton>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function Students() {
  const { cls } = useAdminClass();
  const { filters, setFilters } = useQueryFilters(["search"]);
  const params = { ...filters, limit: ADMIN_PAGE_SIZE };
  const {
    data: students,
    meta,
    error,
    loading,
    reload,
    refresh,
  } = useApiData(`students-${cls.id}-${JSON.stringify(params)}`, () =>
    adminClassesApi.students(cls.id, params),
  );
  const [opened, setOpened] = useState(null);
  const [granting, setGranting] = useState(null);
  const [revoking, setRevoking] = useState(null);

  const revoke = async () => {
    setRevoking((prev) => ({ ...prev, isBusy: true, error: "" }));
    try {
      await adminClassesApi.revokeAccess(cls.id, revoking.student.user_id);
      toast.success("Access revoked");
      setRevoking(null);
      refresh();
    } catch (failure) {
      setRevoking((prev) => ({ ...prev, isBusy: false, error: failure.message }));
    }
  };

  return (
    <div className={styles.sections}>
      <div className={styles.filters}>
        <DebouncedInput
          isSearch
          value={filters.search}
          label="Search name or email"
          onChange={(search) => setFilters({ search })}
        />
        <ActionButton onClick={() => setGranting({})}>
          <PlusIcon size={16} />
          Grant access
        </ActionButton>
      </div>

      {loading && <TableSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {students?.length === 0 && (
        <StateMessage
          icon={<UserIcon size={24} />}
          title={filters.search ? "No students match your search" : "No students yet"}
        />
      )}
      {students?.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Access</th>
                <th>Class progress</th>
                <th>Last lesson</th>
                <th className={styles.alignEnd}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <StudentRow
                  key={student.user_id}
                  student={student}
                  onOpen={setOpened}
                  onRevoke={(target) => setRevoking({ student: target })}
                  onGrant={(target) => setGranting({ student: target })}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {meta?.total > 0 && (
        <PagePagination
          currentPage={meta.page}
          totalPages={meta.pages}
          itemsPerPage={meta.limit}
          totalItems={meta.total}
          onPageChange={(page) => setFilters({ page })}
        />
      )}

      {opened && <StudentDrawer classId={cls.id} student={opened} onClose={() => setOpened(null)} />}
      {granting && (
        <GrantAccessModal
          classId={cls.id}
          student={granting.student}
          onClose={() => setGranting(null)}
          onGranted={() => {
            setGranting(null);
            refresh();
          }}
        />
      )}
      <ConfirmModal
        isOpen={Boolean(revoking)}
        onClose={() => setRevoking(null)}
        onConfirm={revoke}
        isLoading={Boolean(revoking?.isBusy)}
        title="Revoke access?"
        description="The student can no longer watch this class and cannot enroll again on their own."
        itemLabel={revoking?.student.email}
        errorMessage={revoking?.error}
        confirmText="Revoke"
        loadingText="Working…"
        cancelText="Cancel"
      />
    </div>
  );
}

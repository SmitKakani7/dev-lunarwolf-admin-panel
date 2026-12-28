"use client";
import React, { createContext, useContext, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { ROUTES } from "../constants";
import { useApiData } from "../hooks/useApiData";
import { EditIcon } from "../shared/icons";
import {
  Badge,
  Breadcrumbs,
  ErrorState,
  getStatusTone,
  PageHeader,
  ActionButton,
  Skeleton,
  StateMessage,
  TableSkeleton,
} from "../shared/ui";
import { formatStatus } from "../utils/format";
import ClassFormModal from "./ClassFormModal";
import styles from "../styles/admin.module.scss";

const AdminClassContext = createContext(null);
/** { cls, refresh, reload, setCls, openEdit } for the class being managed. */
export const useAdminClass = () => useContext(AdminClassContext);

/** Title, status and tabs shared by Overview, Lessons, Analytics and Students. */
export default function ClassShell({ classId, children }) {
  const pathname = usePathname();
  const [isEditing, setIsEditing] = useState(false);
  const {
    data: cls,
    error,
    loading,
    reload,
    refresh,
    setData,
  } = useApiData(classId, () => adminClassesApi.get(classId));
  const value = useMemo(
    () => ({ cls, refresh, reload, setCls: setData, openEdit: () => setIsEditing(true) }),
    [cls, refresh, reload, setData],
  );

  const tabs = [
    ["overview", "Overview"],
    ["curriculum", "Lessons"],
    ["analytics", "Analytics"],
    ["students", "Students"],
  ];
  const activeTab = tabs.find(([tab]) => pathname.endsWith(`/${tab}`));

  if (error?.status === 404) {
    return (
      <div className={styles.page}>
        <StateMessage title="Class not found">
          <ActionButton href={ROUTES.list}>All classes</ActionButton>
        </StateMessage>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title={cls ? cls.title : loading ? <Skeleton width={260} height={28} /> : "Class"}
        back={
          <Breadcrumbs
            items={[
              { label: "Recorded classes", href: ROUTES.list },
              { label: cls?.title || "Class", href: ROUTES.classTab(classId, "overview") },
              { label: activeTab ? activeTab[1] : "Overview" },
            ]}
          />
        }
      >
        {cls && (
          <>
            <Badge tone={getStatusTone(cls.status)}>{formatStatus(cls.status)}</Badge>
            <ActionButton variant="secondary" onClick={value.openEdit}>
              <EditIcon size={14} />
              Edit details
            </ActionButton>
          </>
        )}
      </PageHeader>
      <nav className={styles.tabs} aria-label="Class pages">
        {tabs.map(([tab, label]) => (
          <Link
            key={tab}
            href={ROUTES.classTab(classId, tab)}
            aria-current={pathname.endsWith(`/${tab}`) ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {loading && <TableSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {cls && <AdminClassContext.Provider value={value}>{children}</AdminClassContext.Provider>}
      {isEditing && cls && (
        <ClassFormModal
          cls={cls}
          onClose={() => setIsEditing(false)}
          onSaved={async () => {
            await refresh();
            setIsEditing(false);
          }}
        />
      )}
    </div>
  );
}

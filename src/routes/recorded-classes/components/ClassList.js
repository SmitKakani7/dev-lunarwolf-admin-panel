"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PagePagination from "@/components/pagePagination";
import ConfirmModal from "../shared/ConfirmModal";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { ADMIN_PAGE_SIZE, ROUTES, SORTS, STATUSES } from "../constants";
import { useApiData } from "../hooks/useApiData";
import { useClassStatus } from "../hooks/useClassStatus";
import { useQueryFilters } from "../hooks/useQueryFilters";
import { DebouncedInput, FilterSelect, PRICE_OPTIONS } from "../shared/fields";
import { EditIcon, PlusIcon, TrashIcon, VideoIcon } from "../shared/icons";
import {
  Badge,
  ErrorState,
  getStatusTone,
  PageHeader,
  ActionButton,
  StateMessage,
  TableSkeleton,
} from "../shared/ui";
import { ClassPrice, ClassThumbnail } from "../shared/ClassMedia";
import { formatLessonCount, formatSort, formatStatus } from "../utils/format";
import ClassFormModal, { EditClassModal } from "./ClassFormModal";
import { ClassStatusActions, PublishProblemsModal } from "./ClassStatusActions";
import styles from "../styles/admin.module.scss";

const FILTERS = ["search", "status", "category_id", "is_free", "sort"];

function ClassRow({ cls, statusControl, onEdit, onDelete }) {
  return (
    <tr>
      <td>
        <div className={styles.classCell}>
          <span className={styles.classThumb}>
            <ClassThumbnail url={cls.thumbnail_url} alt="" />
          </span>
          <span>
            <Link href={ROUTES.classTab(cls.id, "overview")}>{cls.title}</Link>
            <small>
              {cls.instructor_name} · {formatLessonCount(cls.total_lessons_count)}
            </small>
          </span>
        </div>
      </td>
      <td>
        <Badge tone={getStatusTone(cls.status)}>{formatStatus(cls.status)}</Badge>
      </td>
      <td>
        <ClassPrice cls={cls} />
      </td>
      <td className={styles.numeric}>{cls.enrollment_count ?? 0}</td>
      <td>
        <div className={styles.rowActions}>
          <ActionButton variant="secondary" size="small" onClick={() => onEdit(cls)}>
            <EditIcon size={14} />
            Edit
          </ActionButton>
          <ActionButton variant="secondary" size="small" href={ROUTES.classTab(cls.id, "curriculum")}>
            Lessons
          </ActionButton>
          <ClassStatusActions cls={cls} statusControl={statusControl} size="small" />
          <ActionButton
            variant="danger"
            size="small"
            aria-label="Delete"
            title="Delete"
            onClick={() => onDelete(cls)}
          >
            <TrashIcon size={14} />
          </ActionButton>
        </div>
      </td>
    </tr>
  );
}

export default function ClassList() {
  const router = useRouter();
  const { filters, setFilters, clearFilters, hasFilters } = useQueryFilters(FILTERS);
  const categories = useApiData("admin-categories", adminClassesApi.listCategories);
  const params = { ...filters, limit: ADMIN_PAGE_SIZE };
  const {
    data: classes,
    meta,
    error,
    loading,
    reload,
    refresh,
  } = useApiData(JSON.stringify(params), () => adminClassesApi.list(params));
  const statusControl = useClassStatus(refresh);
  const [deleting, setDeleting] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const confirmDelete = async () => {
    const { cls, hasStudents } = deleting;
    setDeleting((prev) => ({ ...prev, isBusy: true, error: "" }));
    if (hasStudents) {
      await statusControl.changeStatus(cls, "archived");
      setDeleting(null);
      return;
    }
    try {
      await adminClassesApi.remove(cls.id);
      setDeleting(null);
      toast.success("Class deleted");
      // Do not stay on a page that has just become empty.
      if (classes.length === 1 && filters.page > 1) setFilters({ page: filters.page - 1 });
      else refresh();
    } catch (failure) {
      setDeleting({
        cls,
        error: failure.message,
        hasStudents: failure.code === "CLASS_HAS_STUDENTS" && cls.status !== "archived",
      });
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader title="Recorded classes" subtitle="Create, publish and manage video classes.">
        <ActionButton variant="secondary" href={ROUTES.categories}>
          Categories
        </ActionButton>
        <ActionButton variant="secondary" href={ROUTES.purchases}>
          Purchases
        </ActionButton>
        <ActionButton onClick={() => setIsCreating(true)}>
          <PlusIcon size={16} />
          New class
        </ActionButton>
      </PageHeader>

      <div className={styles.filters} role="search">
        <DebouncedInput
          isSearch
          value={filters.search}
          label="Search title or instructor"
          onChange={(search) => setFilters({ search })}
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          placeholder="Any status"
          options={STATUSES.map((status) => ({ value: status, label: formatStatus(status) }))}
          onChange={(value) => setFilters({ status: value })}
        />
        <FilterSelect
          label="Category"
          value={filters.category_id}
          placeholder={categories.error ? "Categories unavailable" : "All categories"}
          disabled={!categories.data}
          options={(categories.data || []).map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(value) => setFilters({ category_id: value })}
        />
        <FilterSelect
          label="Price"
          value={filters.is_free}
          placeholder="Free and paid"
          options={PRICE_OPTIONS}
          onChange={(value) => setFilters({ is_free: value })}
        />
        <FilterSelect
          label="Sort by"
          value={filters.sort || SORTS[0]}
          options={SORTS.map((sort) => ({ value: sort, label: formatSort(sort) }))}
          onChange={(value) => setFilters({ sort: value === SORTS[0] ? "" : value })}
        />
        {hasFilters && (
          <ActionButton variant="ghost" onClick={clearFilters}>
            Clear filters
          </ActionButton>
        )}
      </div>

      {loading && <TableSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {classes?.length === 0 && (
        <StateMessage
          icon={<VideoIcon size={24} />}
          title={hasFilters ? "No classes match your filters" : "No classes yet"}
          text={hasFilters ? undefined : "Create a class, add video lessons, then publish it."}
        >
          {hasFilters ? (
            <ActionButton variant="secondary" onClick={clearFilters}>
              Clear filters
            </ActionButton>
          ) : (
            <ActionButton onClick={() => setIsCreating(true)}>New class</ActionButton>
          )}
        </StateMessage>
      )}
      {classes?.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Class</th>
                <th>Status</th>
                <th>Price</th>
                <th className={styles.numeric}>Students</th>
                <th className={styles.alignEnd}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((cls) => (
                <ClassRow
                  key={cls.id}
                  cls={cls}
                  statusControl={statusControl}
                  onEdit={(target) => setEditingId(target.id)}
                  onDelete={(target) => setDeleting({ cls: target })}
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

      {isCreating && (
        <ClassFormModal
          onClose={() => setIsCreating(false)}
          onSaved={(created) => router.push(ROUTES.classTab(created.id, "curriculum"))}
        />
      )}
      {editingId && (
        <EditClassModal
          classId={editingId}
          onClose={() => setEditingId(null)}
          onSaved={async () => {
            await refresh();
            setEditingId(null);
          }}
        />
      )}
      <PublishProblemsModal statusControl={statusControl} />
      <ConfirmModal
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        isLoading={Boolean(deleting?.isBusy)}
        variant={deleting?.hasStudents ? "info" : "danger"}
        title={deleting?.hasStudents ? "Archive this class instead?" : "Delete class?"}
        description={
          deleting?.hasStudents
            ? "Archiving hides the class from the catalog. Students who have it keep access."
            : "This deletes the class with its sections and lessons. It cannot be undone."
        }
        itemLabel={deleting?.cls.title}
        errorMessage={deleting?.error}
        confirmText={deleting?.hasStudents ? "Archive" : "Delete"}
        loadingText="Working…"
        cancelText="Cancel"
      />
    </div>
  );
}

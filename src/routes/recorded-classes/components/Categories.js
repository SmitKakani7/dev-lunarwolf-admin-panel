"use client";
import React, { useState } from "react";
import Link from "next/link";
import ConfirmModal from "../shared/ConfirmModal";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { ROUTES } from "../constants";
import { useApiData } from "../hooks/useApiData";
import { isDefaultCategory, useDefaultCategories } from "../hooks/useDefaultCategories";
import { Toggle } from "../shared/fields";
import { EditIcon, PlusIcon, TrashIcon } from "../shared/icons";
import { ErrorState, PageHeader, ActionButton, StateMessage, TableSkeleton } from "../shared/ui";
import CategoryModal from "./CategoryModal";
import styles from "../styles/admin.module.scss";

export default function Categories() {
  const { data, error, loading, reload, refresh, setData } = useApiData(
    "admin-categories",
    adminClassesApi.listCategories,
  );
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  useDefaultCategories(data, refresh);

  const setActive = async (category, isActive) => {
    setBusyId(category.id);
    try {
      await adminClassesApi.updateCategory(category.id, { is_active: isActive });
      setData((prev) =>
        prev.map((item) => (item.id === category.id ? { ...item, is_active: isActive } : item)),
      );
      return true;
    } catch (failure) {
      toast.error(failure.message);
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    const { category, isInUse } = deleting;
    setDeleting((prev) => ({ ...prev, isBusy: true, error: "" }));
    if (isInUse) {
      const done = await setActive(category, false);
      setDeleting((prev) => (done ? null : { ...prev, isBusy: false }));
      if (done) toast.success("Category deactivated");
      return;
    }
    try {
      await adminClassesApi.deleteCategory(category.id);
      setDeleting(null);
      toast.success("Category deleted");
      refresh();
    } catch (failure) {
      setDeleting({
        category,
        isInUse: failure.code === "CATEGORY_IN_USE",
        error: failure.message,
        isBusy: false,
      });
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader
        title="Categories"
        subtitle="Group classes so students can find them. Every class needs one."
        back={
          <Link href={ROUTES.list} className={styles.backLink}>
            Recorded classes
          </Link>
        }
      >
        <ActionButton onClick={() => setEditing({})}>
          <PlusIcon size={16} />
          Add category
        </ActionButton>
      </PageHeader>

      {loading && <TableSkeleton />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.length === 0 && (
        <StateMessage title="No categories yet" text="Every class needs a category, so add one first.">
          <ActionButton onClick={() => setEditing({})}>Add category</ActionButton>
        </StateMessage>
      )}
      {data?.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Active</th>
                <th className={styles.alignEnd}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((category) => {
                const isLocked = isDefaultCategory(category);
                return (
                  <tr key={category.id}>
                    <td>
                      <strong>{category.name}</strong>
                      {isLocked && <small className={styles.muted}> · Default</small>}
                    </td>
                    <td>
                      <Toggle
                        isLabelHidden
                        label={`${category.name} is active`}
                        checked={category.is_active}
                        disabled={isLocked || busyId === category.id}
                        onChange={(isActive) => setActive(category, isActive)}
                      />
                    </td>
                    <td>
                      {isLocked ? (
                        <div className={styles.rowActions}>
                          <small className={styles.muted}>Always kept</small>
                        </div>
                      ) : (
                        <div className={styles.rowActions}>
                          <ActionButton variant="secondary" size="small" onClick={() => setEditing({ category })}>
                            <EditIcon size={14} />
                            Edit
                          </ActionButton>
                          <ActionButton variant="danger" size="small" onClick={() => setDeleting({ category })}>
                            <TrashIcon size={14} />
                            Delete
                          </ActionButton>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <CategoryModal
          category={editing.category}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refresh();
          }}
        />
      )}
      <ConfirmModal
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        isLoading={Boolean(deleting?.isBusy)}
        variant={deleting?.isInUse ? "info" : "danger"}
        title={deleting?.isInUse ? "Deactivate category instead?" : "Delete category?"}
        description={
          deleting?.isInUse
            ? "A class uses this category. Deactivating hides it from the filters."
            : "This cannot be undone."
        }
        itemLabel={deleting?.category.name}
        errorMessage={deleting?.error}
        confirmText={deleting?.isInUse ? "Deactivate" : "Delete"}
        loadingText="Working…"
        cancelText="Cancel"
      />
    </div>
  );
}

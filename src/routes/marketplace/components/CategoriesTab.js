"use client";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Plus, Search, RefreshCw, Pencil, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import DeleteModal from "@/components/deleteModal";
import {
  getAdminCategories,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
} from "@/api/marketplace";
import { extractPaginatedData } from "@/utils/marketplaceHelpers";
import CategoryFormModal from "./CategoryFormModal";
import styles from "../marketplace.module.scss";

const ITEMS_PER_PAGE = 10;

export default function CategoriesTab() {
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: ITEMS_PER_PAGE };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter === "active") params.is_active = true;
      if (statusFilter === "inactive") params.is_active = false;

      const res = await getAdminCategories(params);
      const data = extractPaginatedData(res);
      setCategories(data.items);
      setTotal(data.total);
    } catch (err) {
      if (err?.status === 403) {
        toast.error("Access denied: You don't have marketplace permission.");
      } else {
        toast.error(err?.message || "Failed to load categories.");
      }
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleSaveCategory = async (payload) => {
    setSaving(true);
    try {
      if (editTarget) {
        const res = await updateAdminCategory(editTarget.id, payload);
        toast.success(res?.message || "Category updated successfully.");
      } else {
        const res = await createAdminCategory(payload);
        toast.success(res?.message || "Category created successfully.");
      }
      setShowModal(false);
      setEditTarget(null);
      await loadCategories();
    } catch (err) {
      if (err?.status === 409 || err?.code === "CATEGORY_ALREADY_EXISTS") {
        // Re-throw so CategoryFormModal displays the inline error
        throw err;
      }
      toast.error(err?.message || "Failed to save category.");
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const res = await deleteAdminCategory(deleteTarget.id);
      toast.success(res?.message || "Category deleted successfully.");
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      if (err?.status === 409 || err?.code === "CATEGORY_IN_USE") {
        const msg =
          err?.message ||
          "Cannot delete: strategies are still using this category. Reassign or delete linked strategies first.";
        setDeleteError(msg);
        toast.error(msg);
      } else {
        toast.error(err?.message || "Failed to delete category.");
        setDeleteTarget(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const tableRows = useMemo(
    () =>
      categories.map((cat) => [
        <div key="name">
          <div className={styles.cellPrimary}>{cat.name}</div>
          {cat.description && (
            <div className={styles.cellSub}>{cat.description}</div>
          )}
        </div>,
        <span key="slug" className={styles.monoBadge}>
          {cat.slug}
        </span>,
        <span key="sort">{cat.sort_order ?? 0}</span>,
        <span key="count" className={styles.countBadge}>
          {cat.strategy_count ?? 0}
        </span>,
        cat.is_active !== false ? (
          <span key="active" className={styles.statusPillActive}>
            <CheckCircle2 size={12} /> Active
          </span>
        ) : (
          <span key="active" className={styles.statusPillInactive}>
            <XCircle size={12} /> Inactive
          </span>
        ),
        <div key="actions" className={styles.actionsRow}>
          <button
            type="button"
            className={styles.iconBtn}
            title="Edit Category"
            onClick={() => {
              setEditTarget(cat);
              setShowModal(true);
            }}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.iconBtnDanger}`}
            title="Delete Category"
            onClick={() => {
              setDeleteError("");
              setDeleteTarget(cat);
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>,
      ]),
    [categories]
  );

  return (
    <div className={styles.contentWrap}>
      {/* Filter Card */}
      <div className={styles.filterCard}>
        <div className={styles.filterRow}>
          <div className={`${styles.filterGroup} ${styles.filterGrow}`}>
            <label htmlFor="mp-cat-search">Search Categories</label>
            <div className={styles.searchWrap}>
              <Search size={15} />
              <input
                id="mp-cat-search"
                type="text"
                className={styles.input}
                placeholder="Search by name or slug..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
          </div>

          <div className={styles.filterGroup}>
            <label htmlFor="mp-cat-status">Status</label>
            <select
              id="mp-cat-status"
              className={styles.select}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="ALL">All Status</option>
              <option value="active">Active Only</option>
              <option value="inactive">Inactive Only</option>
            </select>
          </div>

          <div className={styles.filterActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={loadCategories}
              disabled={loading}
            >
              <RefreshCw size={14} className={loading ? styles.spin : ""} /> Refresh
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => {
                setEditTarget(null);
                setShowModal(true);
              }}
            >
              <Plus size={15} /> Add Category
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <CommonTable
        columns={["Name", "Slug", "Sort Order", "Strategies Count", "Active", "Actions"]}
        rows={tableRows}
        loading={loading}
        emptyMessage="No categories found"
        emptyDescription="Create your first marketplace category to organize strategies."
      />

      {/* Pagination */}
      {total > 0 && (
        <PagePagination
          currentPage={page}
          totalPages={totalPages}
          itemsPerPage={ITEMS_PER_PAGE}
          totalItems={total}
          onPageChange={setPage}
          disabled={loading}
        />
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <CategoryFormModal
          editTarget={editTarget}
          saving={saving}
          onClose={() => {
            if (!saving) {
              setShowModal(false);
              setEditTarget(null);
            }
          }}
          onSubmit={handleSaveCategory}
        />
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Category"
          description={
            <div>
              <p style={{ margin: 0 }}>
                Are you sure you want to delete category{" "}
                <strong>&ldquo;{deleteTarget.name}&rdquo;</strong>?
              </p>
              {deleteError && (
                <div
                  className={styles.inlineBannerError}
                  style={{ marginTop: 12, textAlign: "left" }}
                >
                  {deleteError}
                </div>
              )}
            </div>
          }
          isLoading={deleting}
          onClose={() => {
            if (!deleting) {
              setDeleteTarget(null);
              setDeleteError("");
            }
          }}
          onDelete={handleDeleteConfirm}
        />
      )}
    </div>
  );
}

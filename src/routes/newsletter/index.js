"use client";
import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { useNewsletter } from "@/hooks/useNewsletter";
import DeleteModal from "@/components/deleteModal";
import { Plus, Edit, Trash2, X, Mail, RefreshCw, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { PageInput } from "@/components/pagePagination";
import styles from "./newsletter.module.scss";

export default function NewsletterPage() {
  // Authentication & Permissions
  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;

  const permissions = useMemo(() => {
    if (reduxPermissions) return reduxPermissions;
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("permissions") || "[]");
    } catch {
      return [];
    }
  }, [reduxPermissions]);

  const userRole = (
    authState?.user?.roles?.name ||
    authState?.allRoles?.[authState?.user?.role_id] ||
    ""
  ).toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";

  const canViewNewsletter = hasNoRestrictions || permissions.includes("newsletter");
  const canManageNewsletter = hasNoRestrictions || permissions.includes("newsletter");

  // Hook State
  const {
    subscribers,
    total,
    totalPages,
    loading,
    saving,
    deleting,
    getSubscribers,
    addSubscriber,
    editSubscriber,
    removeSubscriber,
  } = useNewsletter();

  // Filters & Pagination State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modal State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formEmail, setFormEmail] = useState("");

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1); // reset to first page on search change
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch subscribers when page, limit, or search change
  useEffect(() => {
    if (canViewNewsletter) {
      getSubscribers({ page, limit, search: debouncedSearch });
    }
  }, [page, limit, debouncedSearch, getSubscribers, canViewNewsletter]);

  // Open Form Modal
  const openFormModal = (item = null) => {
    if (item) {
      setEditTarget(item);
      setFormEmail(item.email || "");
    } else {
      setEditTarget(null);
      setFormEmail("");
    }
    setShowFormModal(true);
  };

  // Submit Add/Edit form
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formEmail.trim()) return;

    let success = false;
    if (editTarget) {
      success = await editSubscriber(editTarget.id, formEmail.trim());
    } else {
      success = await addSubscriber(formEmail.trim());
    }

    if (success) {
      setShowFormModal(false);
      getSubscribers({ page, limit, search: debouncedSearch });
    }
  };

  // Confirm deletion
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const success = await removeSubscriber(deleteTarget.id);
    if (success) {
      setDeleteTarget(null);
      // If deleting the last item on the page, go to the previous page
      const newPage = (subscribers.length === 1 && page > 1) ? page - 1 : page;
      setPage(newPage);
      getSubscribers({ page: newPage, limit, search: debouncedSearch });
    }
  };

  if (!canViewNewsletter) {
    return (
      <div className={styles.container}>
        <div className={styles.noAccess}>
          <h3>Access Denied</h3>
          <p>You do not have permission to view this page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.contentWrap}>

        <div className={styles.filterCard}>
          <div className={styles.filterRow}>
            <div className={styles.filterGroup}>
              <label>Search Email</label>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  placeholder="Search by email..."
                  className={styles.input}
                  style={{ paddingLeft: "32px", width: "240px" }}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  maxLength={100}
                />
                <Search size={14} className={styles.muted} style={{ position: "absolute", left: "10px", top: "12px" }} />
              </div>
            </div>

          </div>
        </div>

        {/* Subscribers Table */}
        <div className={styles.tableContainer}>
          {loading ? (
            <table>
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Email</th>
                  <th>Subscribed At</th>
                  {canManageNewsletter && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {[...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td>
                      <div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "20px" }} />
                    </td>
                    <td>
                      <div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "180px" }} />
                    </td>
                    <td>
                      <div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "100px" }} />
                    </td>
                    {canManageNewsletter && (
                      <td>
                        <div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "100px" }} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : subscribers.length === 0 ? (
            <div className={styles.hint} style={{ textAlign: "center", padding: "40px 16px" }}>
              No subscriber records found.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Email Address</th>
                  <th>Subscribed At</th>
                  {canManageNewsletter && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {subscribers.map((item, index) => (
                  <tr key={item.id}>
                    <td>{(page - 1) * limit + index + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.email}</td>
                    <td className={styles.muted}>
                      {item.created_at ? new Date(item.created_at).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                      }) : "N/A"}
                    </td>
                    {canManageNewsletter && (
                      <td>
                        <div className={styles.actionBtns}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.danger} ${styles.sm}`}
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {!loading && total > 10 && (
          <div className={styles.pagination}>
            <div className={styles.pageInfo}>
              Showing <strong>{(page - 1) * limit + 1}</strong> to <strong>{Math.min(page * limit, total)}</strong> of <strong>{total}</strong> subscribers
            </div>
            <div className={styles.pageControls}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginRight: "12px" }}>
                <span className={styles.muted} style={{ fontSize: "12px" }}>Show:</span>
                <select
                  className={styles.sel}
                  style={{ height: "30px", minWidth: "60px", padding: "2px 5px" }}
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
              <button
                className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft size={14} /> Prev
              </button>
              <span style={{ fontSize: "13px", margin: "0 4px", display: "inline-flex", alignItems: "center" }}>
                Page <PageInput page={page} totalPages={totalPages} onPageChange={setPage} size="sm" disabled={loading} /> of{" "}
                <strong style={{ marginLeft: "4px" }}>{totalPages || 1}</strong>
              </span>
              <button
                className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Modal Overlay */}
      {showFormModal && (
        <div className={styles.overlay} onClick={() => setShowFormModal(false)}>
          <div className={styles.modal} style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>{editTarget ? "Edit Subscriber" : "Add Subscriber"}</h3>
              <button className={styles.modalClose} onClick={() => setShowFormModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className={styles.modalForm}>
              <div className={styles.formGroup}>
                <label>Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="subscriber@example.com"
                  className={styles.input}
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  maxLength={100}
                />
              </div>
              <div className={styles.modalFoot}>
                <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={() => setShowFormModal(false)} disabled={saving}>
                  Cancel
                </button>
                <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={saving}>
                  {saving ? <RefreshCw size={13} className="animate-spin" /> : "Save"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Subscriber"
          description={
            <p>
              Are you sure you want to unsubscribe and delete <strong>{deleteTarget.email}</strong>? This action cannot be undone.
            </p>
          }
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteConfirm}
          isLoading={deleting}
        />
      )}
    </div>
  );
}

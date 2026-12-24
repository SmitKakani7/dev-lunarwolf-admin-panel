"use client";
import React, { useState, useEffect, useMemo } from "react";
import { useSelector } from "react-redux";
import { useContactInquiries } from "@/hooks/useContactInquiries";
import DeleteModal from "@/components/deleteModal";
import { Search, ChevronLeft, ChevronRight, Eye, Trash2, X, MessageSquare, Mail, Phone, Globe, User } from "lucide-react";
import { PageInput } from "@/components/pagePagination";
import styles from "./contactInquiries.module.scss";

export default function ContactInquiriesPage() {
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

  const canView = hasNoRestrictions || permissions.includes("contact_inquiries");
  const canManage = hasNoRestrictions || permissions.includes("contact_inquiries");

  // Hook State
  const {
    inquiries,
    total,
    totalPages,
    loading,
    updating,
    deleting,
    getInquiries,
    changeStatus,
    removeInquiry,
  } = useContactInquiries();

  // Filters & Pagination State
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Modal State
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // Fetch inquiries when page, limit, search, or status changes
  useEffect(() => {
    if (canView) {
      getInquiries({ page, limit, search: debouncedSearch, status: statusFilter });
    }
  }, [page, limit, debouncedSearch, statusFilter, getInquiries, canView]);

  // Handle status change
  const handleStatusChange = async (id, newStatus) => {
    const success = await changeStatus(id, newStatus);
    if (success) {
      getInquiries({ page, limit, search: debouncedSearch, status: statusFilter });
      if (viewTarget?.id === id) {
        setViewTarget((prev) => ({ ...prev, status: newStatus }));
      }
    }
  };

  // Confirm deletion
  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const success = await removeInquiry(deleteTarget.id);
    if (success) {
      setDeleteTarget(null);
      const newPage = (inquiries.length === 1 && page > 1) ? page - 1 : page;
      setPage(newPage);
      getInquiries({ page: newPage, limit, search: debouncedSearch, status: statusFilter });
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "unread":
        return <span className={`${styles.badge} ${styles.badgeUnread}`}>Unread</span>;
      case "read":
        return <span className={`${styles.badge} ${styles.badgeRead}`}>Read</span>;
      case "replied":
        return <span className={`${styles.badge} ${styles.badgeReplied}`}>Replied</span>;
      case "archived":
        return <span className={`${styles.badge} ${styles.badgeArchived}`}>Archived</span>;
      default:
        return <span className={`${styles.badge}`}>{status}</span>;
    }
  };

  if (!canView) {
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

        {/* Filter Card */}
        <div className={styles.filterCard}>
          <div className={styles.filterRow}>
            <div className={styles.filterGroup}>
              <label>Search</label>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  placeholder="Search by name, email, phone, country..."
                  className={styles.input}
                  style={{ paddingLeft: "32px", width: "320px" }}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  maxLength={100}
                />
                <Search size={14} className={styles.muted} style={{ position: "absolute", left: "10px", top: "12px" }} />
              </div>
            </div>

            <div className={styles.filterGroup}>
              <label>Status</label>
              <select
                className={styles.sel}
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              >
                <option value="">All</option>
                <option value="unread">Unread</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>
        </div>

        {/* Inquiries Table */}
        <div className={styles.tableContainer}>
          {loading ? (
            <table>
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Country</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Date</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {[...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "20px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "120px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "160px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "80px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "100px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "60px" }} /></td>
                    <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "100px" }} /></td>
                    {canManage && (
                      <td><div className={`${styles.skBase} ${styles.skLine}`} style={{ width: "100px" }} /></td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : inquiries.length === 0 ? (
            <div className={styles.hint} style={{ textAlign: "center", padding: "40px 16px" }}>
              No contact inquiries found.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Sr.</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Country</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Date</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {inquiries.map((item, index) => (
                  <tr key={item.id}>
                    <td>{(page - 1) * limit + index + 1}</td>
                    <td style={{ fontWeight: 600 }}>{item.name}</td>
                    <td>{item.email}</td>
                    <td>{item.country}</td>
                    <td>{item.phone}</td>
                    <td>{getStatusBadge(item.status)}</td>
                    <td className={styles.muted}>{formatDate(item.created_at)}</td>
                    {canManage && (
                      <td>
                        <div className={styles.actionBtns}>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                            onClick={() => {
                              setViewTarget(item);
                              if (item.status === "unread") {
                                handleStatusChange(item.id, "read");
                              }
                            }}
                          >
                            <Eye size={12} /> View
                          </button>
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
              Showing <strong>{(page - 1) * limit + 1}</strong> to <strong>{Math.min(page * limit, total)}</strong> of <strong>{total}</strong> inquiries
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

      {/* View Detail Modal */}
      {viewTarget && (
        <div className={styles.overlay} onClick={() => setViewTarget(null)}>
          <div className={styles.modal} style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3>Contact Inquiry Details</h3>
              <button className={styles.modalClose} onClick={() => setViewTarget(null)}>
                <X size={16} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.detailGrid}>
                <div className={styles.detailItem}>
                  <div className={styles.detailIcon}><User size={14} /></div>
                  <div className={styles.detailContent}>
                    <span className={styles.detailLabel}>Name</span>
                    <span className={styles.detailValue}>{viewTarget.name}</span>
                  </div>
                </div>
                <div className={styles.detailItem}>
                  <div className={styles.detailIcon}><Mail size={14} /></div>
                  <div className={styles.detailContent}>
                    <span className={styles.detailLabel}>Email</span>
                    <span className={styles.detailValue}>{viewTarget.email}</span>
                  </div>
                </div>
                <div className={styles.detailItem}>
                  <div className={styles.detailIcon}><Globe size={14} /></div>
                  <div className={styles.detailContent}>
                    <span className={styles.detailLabel}>Country</span>
                    <span className={styles.detailValue}>{viewTarget.country}</span>
                  </div>
                </div>
                <div className={styles.detailItem}>
                  <div className={styles.detailIcon}><Phone size={14} /></div>
                  <div className={styles.detailContent}>
                    <span className={styles.detailLabel}>Phone</span>
                    <span className={styles.detailValue}>{viewTarget.phone}</span>
                  </div>
                </div>
              </div>

              <div className={styles.messageSection}>
                <div className={styles.messageSectionHead}>
                  <MessageSquare size={14} />
                  <span>Message</span>
                </div>
                <div className={styles.messageBody}>
                  {viewTarget.message}
                </div>
              </div>

              <div className={styles.detailMeta}>
                <div>
                  <span className={styles.detailLabel}>Status: </span>
                  {getStatusBadge(viewTarget.status)}
                </div>
                <div className={styles.muted} style={{ fontSize: "12px" }}>
                  Submitted: {formatDate(viewTarget.created_at)}
                </div>
              </div>

              {canManage && (
                <div className={styles.statusActions}>
                  <span className={styles.detailLabel} style={{ marginRight: "8px" }}>Mark as:</span>
                  {["unread", "read", "replied", "archived"].filter((s) => s !== viewTarget.status).map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                      disabled={updating}
                      onClick={() => handleStatusChange(viewTarget.id, s)}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <DeleteModal
          title="Delete Inquiry"
          description={
            <p>
              Are you sure you want to delete the inquiry from <strong>{deleteTarget.name}</strong> ({deleteTarget.email})? This action cannot be undone.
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

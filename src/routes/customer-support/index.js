"use client";
import React, { useCallback, useEffect, useMemo, useState, Suspense } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { useSelector } from "react-redux";
import { Headphones, CircleHelp, RefreshCw, Inbox, UserCheck, Layers, X } from "lucide-react";
import CommonSearch from "@/components/commonSearch";
import DeleteModal from "@/components/deleteModal";
import PhoneCallLink from "@/components/PhoneCallLink";
import PagePagination from "@/components/pagePagination";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import { fetchLookupItems } from "@/api/supabaseLookups";
import {
  acceptTicket,
  assignTicket,
  deleteTicket,
  fetchSupportTicketCounts,
  fetchSupportTickets,
  fetchTicketStatuses,
  getEmployeeDisplayName,
  releaseTicket,
  subscribeSupportTickets,
  updateTicket,
} from "@/api/supportTickets";
import AssignTicketModal from "./components/AssignTicketModal";
import TicketDetailModal from "./components/TicketDetailModal";
import styles from "./tickets.module.scss";

const STATUS_COLORS = {
  OPEN: "#38bdf8",
  IN_PROGRESS: "#f5be60",
  RESOLVED: "#34d399",
  CLOSED: "#91a0a9",
};

function formatDate(value) {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return "—";
  }
}

function SupportTicketsContent() {
  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;
  const permissions = reduxPermissions ?? (() => {
    if (typeof window === "undefined") return null;
    try {
      return JSON.parse(localStorage.getItem("permissions") || "null");
    } catch {
      return null;
    }
  })();

  const reduxUser = authState?.user;
  const user = reduxUser ?? (() => {
    if (typeof window === "undefined") return null;
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  const userRole = (user?.roles?.name || authState?.allRoles?.[user?.role_id] || "").toLowerCase().trim();
  const hasNoRestrictions =
    userRole === "admin" ||
    userRole === "super admin" ||
    userRole === "superadmin" ||
    userRole === "super-admin";
  const permSet = useMemo(
    () => new Set((permissions || []).map((p) => String(p).toLowerCase().trim())),
    [permissions]
  );

  const hasSupportTickets = hasNoRestrictions || permSet.has("support_tickets");
  const hasAssignTicket = hasNoRestrictions || permSet.has("assign_ticket");
  const hasAssignedSupport = hasNoRestrictions || permSet.has("assigned_support_tickets");
  const hasAllSupport = hasNoRestrictions || permSet.has("all_support_tickets");

  const canViewTickets =
    hasSupportTickets ||
    hasAssignTicket ||
    hasAssignedSupport ||
    hasAllSupport;
  const canViewOpenPool = hasSupportTickets || hasAssignTicket || hasAllSupport;
  const canViewMyTickets = hasSupportTickets || hasAssignedSupport || hasAllSupport;
  const canViewAllTickets = hasAllSupport;
  const canAssignTicket = hasAssignTicket || hasAllSupport;
  const canDeleteTicket = hasAllSupport;
  const canClaimOrRelease = hasSupportTickets || hasAssignedSupport || hasAllSupport;

  const [view, setView] = useState("open");
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({ open: 0, mine: 0, all: 0 });
  const [statuses, setStatuses] = useState([]);
  const [projects, setProjects] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [detailTicket, setDetailTicket] = useState(null);
  const [assignTicketTarget, setAssignTicketTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [limit, setLimit] = useState(10);

  const tabs = useMemo(() => {
    const list = [];
    if (canViewOpenPool) list.push({ key: "open", label: "Open pool", count: counts.open });
    if (canViewMyTickets) list.push({ key: "mine", label: "My tickets", count: counts.mine });
    if (canViewAllTickets) list.push({ key: "all", label: "All tickets", count: counts.all });
    return list;
  }, [canViewOpenPool, canViewMyTickets, canViewAllTickets, counts]);

  useEffect(() => {
    if (tabs.length > 0 && !tabs.some((t) => t.key === view)) {
      setView(tabs[0].key);
    }
  }, [tabs, view]);

  useHeaderContent(
    () => (
      <CommonSearch
        placeholder="Search ticket ID, name, email, phone..."
        value={search}
        onChange={(e) => setSearch(e.target.value.trimStart())}
      />
    ),
    [search]
  );

  const loadCounts = useCallback(async () => {
    if (!canViewTickets) return;
    try {
      const next = await fetchSupportTicketCounts(user?.id, projectFilter);
      setCounts(next);
    } catch (err) {
      console.error(err);
    }
  }, [canViewTickets, user?.id, projectFilter]);

  const loadTickets = useCallback(async () => {
    if (!canViewTickets) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchSupportTickets({
        page,
        limit,
        search,
        status: view === "open" ? "" : statusFilter,
        projectId: projectFilter,
        view,
        userId: user?.id,
      });
      setTickets(res.data);
      setTotal(res.total);
    } catch (err) {
      toast.error(err.message || "Failed to fetch customer support tickets");
    } finally {
      setLoading(false);
    }
  }, [canViewTickets, page, limit, search, statusFilter, projectFilter, view, user?.id]);

  useEffect(() => {
    if (!canViewTickets) return;
    fetchTicketStatuses().then(setStatuses).catch(console.error);
    fetchLookupItems("projects").then(setProjects).catch(console.error);
  }, [canViewTickets]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, projectFilter, view]);

  useEffect(() => {
    if (!canViewTickets) return;
    const timer = setTimeout(() => {
      loadTickets();
      loadCounts();
    }, 300);
    return () => clearTimeout(timer);
  }, [canViewTickets, loadTickets, loadCounts]);

  useEffect(() => {
    if (!canViewTickets) return;
    const unsubscribe = subscribeSupportTickets(() => {
      loadTickets();
      loadCounts();
    });
    return unsubscribe;
  }, [canViewTickets, loadTickets, loadCounts]);

  const handleRefresh = async () => {
    if (loading || refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        loadTickets(),
        loadCounts(),
        fetchTicketStatuses().then(setStatuses).catch(console.error),
        fetchLookupItems("projects").then(setProjects).catch(console.error),
      ]);
    } finally {
      setRefreshing(false);
    }
  };

  const employeeName = getEmployeeDisplayName(user);

  const handleAccept = async (ticket) => {
    setActionId(ticket.ticket_id);
    try {
      await acceptTicket(ticket.ticket_id, {
        employeeId: user?.id,
        employeeName,
      });
      toast.success(`Ticket ${ticket.ticket_id} claimed`);
      loadTickets();
      loadCounts();
    } catch (err) {
      toast.error(err.message || "Failed to claim ticket");
    } finally {
      setActionId(null);
    }
  };

  const handleRelease = async (ticket) => {
    setActionId(ticket.ticket_id);
    try {
      await releaseTicket(ticket.ticket_id, { employeeId: user?.id });
      toast.success(`Ticket ${ticket.ticket_id} released to the open pool`);
      loadTickets();
      loadCounts();
    } catch (err) {
      toast.error(err.message || "Failed to release ticket");
    } finally {
      setActionId(null);
    }
  };

  const handleAssign = async ({ employeeId, employeeName: name, adminNotes }) => {
    if (!assignTicketTarget) return;
    setSaving(true);
    try {
      await assignTicket(assignTicketTarget.ticket_id, {
        employeeId,
        employeeName: name,
        adminNotes,
      });
      toast.success(`Ticket ${assignTicketTarget.ticket_id} assigned`);
      setAssignTicketTarget(null);
      loadTickets();
      loadCounts();
    } catch (err) {
      toast.error(err.message || "Failed to assign ticket");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (payload) => {
    if (!detailTicket) return;
    const isClosed = String(detailTicket?.status || "").toUpperCase() === "CLOSED";
    if (isClosed && payload.status && payload.status !== detailTicket.status) {
      toast.error("Ticket is closed and its status cannot be changed");
      return;
    }
    setSaving(true);
    try {
      await updateTicket(detailTicket.ticket_id, {
        ...payload,
        status: isClosed ? detailTicket.status : payload.status,
      });
      toast.success(`Ticket ${detailTicket.ticket_id} updated`);
      setDetailTicket(null);
      loadTickets();
      loadCounts();
    } catch (err) {
      toast.error(err.message || "Failed to update ticket");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteTicket(deleteTarget.ticket_id);
      toast.success(`Ticket ${deleteTarget.ticket_id} removed`);
      setDeleteTarget(null);
      if (tickets.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        loadTickets();
        loadCounts();
      }
    } catch (err) {
      toast.error(err.message || "Failed to delete ticket");
    } finally {
      setSaving(false);
    }
  };

  const canUpdateTicket = (ticket) => {
    if (!ticket) return false;
    if (canViewAllTickets) return true;
    return Boolean(
      canClaimOrRelease &&
      ticket.assigned_to &&
      user?.id &&
      ticket.assigned_to === user.id
    );
  };

  const projectMap = useMemo(() => {
    const map = new Map();
    (projects || []).forEach((p) => {
      if (p?.id !== undefined && p?.id !== null) {
        map.set(String(p.id), p.label || p.value || "");
      }
    });
    return map;
  }, [projects]);

  const projectLabel = (ticket) => {
    if (ticket?.projects?.label || ticket?.projects?.value) {
      return ticket.projects.label || ticket.projects.value;
    }
    if (ticket?.project_id !== undefined && ticket?.project_id !== null && ticket?.project_id !== "") {
      return projectMap.get(String(ticket.project_id)) || `Project #${ticket.project_id}`;
    }
    return null;
  };

  const statusLabel = (name) => statuses.find((s) => s.name === name)?.label || name || "—";
  const totalPages = Math.ceil(total / limit) || 1;

  if (permissions !== null && !canViewTickets) {
    return (
      <div className={styles.container}>
        <div className={styles.noAccess}>
          <h3>Access Denied</h3>
          <p>You do not have permission to view customer support.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Customer Support</h1>
          <p className={styles.pageSubtitle}>
            Claim open tickets, update status, and manage customer support without exposing employee identity to users.
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.refreshBtn}
            onClick={handleRefresh}
            disabled={loading || refreshing}
            title="Refresh customer support tickets"
          >
            <RefreshCw size={15} className={loading || refreshing ? styles.spin : ""} />
            <span>{loading || refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
          <button
            type="button"
            className={styles.helpBtn}
            onClick={() => setShowHelpModal(true)}
            title="Support Queue Guide"
            aria-label="Help"
          >
            <CircleHelp size={18} />
          </button>
        </div>
      </div>

      <div className={styles.kpiGrid}>
        {canViewOpenPool && (
          <div className={classNames(styles.kpiCard, styles.kpiOpen)}>
            <div className={styles.kpiTop}>
              <span>Open pool</span>
              <div className={styles.kpiIcon}>
                <Inbox size={16} />
              </div>
            </div>
            <strong>{counts.open}</strong>
          </div>
        )}
        {canViewMyTickets && (
          <div className={classNames(styles.kpiCard, styles.kpiMine)}>
            <div className={styles.kpiTop}>
              <span>My assigned</span>
              <div className={styles.kpiIcon}>
                <UserCheck size={16} />
              </div>
            </div>
            <strong>{counts.mine}</strong>
          </div>
        )}
        {canViewAllTickets && (
          <div className={classNames(styles.kpiCard, styles.kpiAll)}>
            <div className={styles.kpiTop}>
              <span>All tickets</span>
              <div className={styles.kpiIcon}>
                <Layers size={16} />
              </div>
            </div>
            <strong>{counts.all}</strong>
          </div>
        )}
      </div>

      <div className={styles.filterCard}>
        <div className={styles.toolbar}>
          <div className={styles.tabs}>
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={classNames(styles.tab, { [styles.tabActive]: view === tab.key })}
                onClick={() => {
                  setView(tab.key);
                  setPage(1);
                }}
              >
                {tab.label}
                <span className={styles.tabCount}>{tab.count}</span>
              </button>
            ))}

            <div className={styles.projectFilterInline}>
              <select
                className={styles.sel}
                value={projectFilter}
                aria-label="Filter by project"
                onChange={(e) => {
                  setProjectFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.label || p.value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {view !== "open" && (
            <div className={styles.filterInline}>
              <label>Status</label>
              <select
                className={styles.sel}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All statuses</option>
                {statuses.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.label || s.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table>
          <thead>
            <tr>
              <th>Sr No.</th>
              <th>Ticket</th>
              <th>Project</th>
              <th>Name</th>
              <th>Contact</th>
              <th>Description</th>
              <th>Status</th>
              <th>Assigned</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 10 }).map((__, j) => (
                    <td key={j}>
                      <div className={classNames(styles.skBase, styles.skLine)} style={{ width: j === 5 ? "180px" : "80px" }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: "center", padding: "48px 20px" }}>
                  <div className={styles.emptyState}>
                    <Headphones size={20} />
                    <span>No tickets in this view.</span>
                  </div>
                </td>
              </tr>
            ) : (
              tickets.map((item, idx) => {
                const color = STATUS_COLORS[item.status] || "#34d399";
                const busy = actionId === item.ticket_id;
                const isAssigned = Boolean(item.assigned_to || item.assigned_to_name);
                const isClosed = String(item.status || "").toUpperCase() === "CLOSED";
                const projectName = projectLabel(item);
                return (
                  <tr key={item.id || item.ticket_id}>
                    <td>{(page - 1) * limit + idx + 1}</td>
                    <td>
                      <span className={styles.ticketId} onClick={() => setDetailTicket(item)}>
                        {item.ticket_id || "—"}
                      </span>
                    </td>
                    <td>
                      {projectName ? (
                        <span className={styles.projectBadge}>{projectName}</span>
                      ) : (
                        <span className={styles.muted}>—</span>
                      )}
                    </td>
                    <td>
                      <strong className={styles.customerName}>{item.name || "—"}</strong>
                      <div className={styles.customerEmail}>{item.email || ""}</div>
                    </td>
                    <td>
                      <PhoneCallLink phoneNumber={item.contact_no} />
                    </td>
                    <td>
                      <div className={styles.descCell} title={item.description || ""}>
                        {item.description || "—"}
                      </div>
                    </td>
                    <td>
                      <span
                        className={styles.statusBadge}
                        style={{
                          borderLeft: `3px solid ${color}`,
                          background: `${color}1c`,
                          color,
                        }}
                      >
                        {statusLabel(item.status)}
                      </span>
                    </td>
                    <td>{item.assigned_to_name || "—"}</td>
                    <td className={styles.muted}>{formatDate(item.created_at)}</td>
                    <td>
                      <div className={styles.actionBtns}>
                        <button
                          type="button"
                          className={classNames(styles.btn, styles.ghost, styles.sm)}
                          onClick={() => setDetailTicket(item)}
                        >
                          View
                        </button>
                        {canClaimOrRelease && view === "open" && !isClosed && (
                          <button
                            type="button"
                            className={classNames(styles.btn, styles.primary, styles.sm)}
                            disabled={busy}
                            onClick={() => handleAccept(item)}
                          >
                            {busy ? "Claiming..." : "Claim"}
                          </button>
                        )}
                        {canClaimOrRelease && view === "mine" && !isClosed && (
                          <button
                            type="button"
                            className={classNames(styles.btn, styles.ghost, styles.sm)}
                            disabled={busy}
                            onClick={() => handleRelease(item)}
                          >
                            {busy ? "Releasing..." : "Release"}
                          </button>
                        )}
                        {canAssignTicket && !isAssigned && !isClosed && (view === "all" || view === "open") && (
                          <button
                            type="button"
                            className={classNames(styles.btn, styles.ghost, styles.sm)}
                            onClick={() => setAssignTicketTarget(item)}
                          >
                            Assign
                          </button>
                        )}
                        {canDeleteTicket && (
                          <button
                            type="button"
                            className={classNames(styles.btn, styles.danger, styles.sm)}
                            onClick={() => setDeleteTarget(item)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {total > 0 && (
        <div className={styles.paginationWrapper}>
          <PagePagination
            currentPage={page}
            totalPages={totalPages}
            itemsPerPage={limit}
            totalItems={total}
            onPageChange={setPage}
            onItemsPerPageChange={(newLimit) => {
              setLimit(newLimit);
              setPage(1);
            }}
            itemsPerPageOptions={[10, 25, 50, 100]}
          />
        </div>
      )}

      {detailTicket && (
        <TicketDetailModal
          ticket={detailTicket}
          statuses={statuses}
          canUpdate={canUpdateTicket(detailTicket)}
          onClose={() => setDetailTicket(null)}
          onSubmit={handleUpdate}
          isLoading={saving}
        />
      )}

      {assignTicketTarget && (
        <AssignTicketModal
          ticket={assignTicketTarget}
          onClose={() => setAssignTicketTarget(null)}
          onSubmit={handleAssign}
          isLoading={saving}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          title="Delete Ticket"
          description={
            <p>
              Are you sure you want to delete <strong>{deleteTarget.ticket_id}</strong>? This also removes any attached screenshot.
            </p>
          }
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDelete}
          isLoading={saving}
        />
      )}

      {showHelpModal && (
        <div className={styles.modalOverlay} onClick={() => setShowHelpModal(false)}>
          <div className={styles.modal} style={{ maxWidth: 500 }} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Customer Support Guide</h2>
              <button className={styles.closeBtn} onClick={() => setShowHelpModal(false)} type="button" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.helpList}>
                <div className={styles.helpItem}>
                  <strong>Open pool</strong>
                  <p>Unassigned tickets with Open status. Click <b>Claim</b> to take ownership or <b>Assign</b> to route to an employee.</p>
                </div>
                <div className={styles.helpItem}>
                  <strong>My tickets</strong>
                  <p>Active tickets assigned to you. Update status, add internal notes, or click <b>Release</b> to return a ticket to the open pool.</p>
                </div>
                <div className={styles.helpItem}>
                  <strong>Closed tickets</strong>
                  <p>Once a ticket status is set to <b>Closed</b>, its status is locked and cannot be reopened.</p>
                </div>
              </div>
            </div>
            <div className={styles.modalFooter}>
              <button type="button" className={classNames(styles.btn, styles.ghost)} onClick={() => setShowHelpModal(false)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SupportTicketsPage() {
  return (
    <Suspense fallback={<div className={styles.container} />}>
      <SupportTicketsContent />
    </Suspense>
  );
}

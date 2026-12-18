"use client";
import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import styles from "./crm.module.scss";
import { useCrm } from "@/hooks/useCrm";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import CommonSearch from "@/components/commonSearch";
import Dropdown from "@/components/dropdown";
import LeadFormModal from "./components/LeadFormModal";
import LeadDetailModal from "./components/LeadDetailModal";
import UpdateLeadStatusModal from "./components/UpdateLeadStatusModal";
import AssignLeadModal from "./components/AssignLeadModal";
import MeetingFormModal from "./components/MeetingFormModal";
import FollowUpFormModal from "./components/FollowUpFormModal";
import { LEAD_STATUSES } from "./components/UpdateLeadStatusModal";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import DeleteModal from "@/components/deleteModal";
import PhoneCallLink from "@/components/PhoneCallLink";
import { fetchLookupItems } from "@/api/supabaseLookups";
import { fetchUsersWithRoles } from "@/api/supabaseRoles";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from "recharts";
import MetricCard from "@/components/metricCard";
import {
  BarChart2,
  Users,
  Target,
  TrendingUp,
  AlertCircle,
  ListFilter,
  Layers,
  PieChart as PieIcon,
  Award,
} from "lucide-react";

const EyeIcon = "/assets/icons/Eye.svg";
const EditIcon = "/assets/icons/Edit.svg";
const AssignIcon = "/assets/icons/Edit.svg";
const DeleteIcon = "/assets/icons/Delete.svg";

const LEAD_COLS = ["Sr No.", "Name", "Phone", "Source", "Project", "Status", "Created", "Actions"];

const STATUS_COLORS = {
  NEW: "#CBD5E1",
  REVISIT_LATER: "#475569",
  CONTACTED: "#93C5FD",
  MEETING_SCHEDULED: "#60A5FA",
  DEMO_DONE: "#3B82F6",
  IN_CLOSING: "#1D4ED8",
  WON: "#10B981",
  LOST: "#EF4444",
};

export default function CrmPage() {
  return (
    <Suspense fallback={null}>
      <CrmPageInner />
    </Suspense>
  );
}

function CrmPageInner() {
  const searchParams = useSearchParams();
  const authState = useSelector((state) => state.auth);
  const user = authState?.user;

  const userPermissions = authState?.permissions || [];
  const userRole = (user?.roles?.name || authState?.allRoles?.[user?.role_id] || "").toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";
  const canCreateLead = hasNoRestrictions || userPermissions.includes("create_lead");
  const canAssignLead = hasNoRestrictions || userPermissions.includes("assign_lead");
  const canViewAllLeads = hasNoRestrictions || userPermissions.includes("view_all_leads");

  const {
    leads, leadsLoading, fetchLeads,
    selectedLead, detailLoading, fetchLeadById, clearSelectedLead,
    addLead, changeLeadStatus, reassignLead,
    addMeeting, saveMeetingMom,
    addFollowUp, deleteLead,
    dashboard, dashboardLoading, fetchDashboard,
  } = useCrm();

  const canDeleteLead = hasNoRestrictions || userPermissions.includes("delete_lead");

  const canViewDashboard = hasNoRestrictions || userPermissions.includes("crm_dashboard");
  const canViewLeads = hasNoRestrictions || userPermissions.includes("crm_leads");

  const firstAllowedTab = React.useMemo(() => {
    if (canViewDashboard) return "dashboard";
    if (canViewLeads) return "leads";
    return "dashboard";
  }, [canViewDashboard, canViewLeads]);

  // Get tab from URL query parameter, default to "dashboard"
  const [activeTab, setActiveTab] = useState("dashboard");

  // Update activeTab when URL changes and validate permissions
  useEffect(() => {
    if (!authState?.permissions) return;
    const tabParam = searchParams.get("tab");
    const isAllowed =
      (tabParam === "dashboard" && canViewDashboard) ||
      (tabParam === "leads" && canViewLeads);

    if (isAllowed) {
      setActiveTab(tabParam);
    } else {
      setActiveTab(firstAllowedTab);
    }
  }, [searchParams, authState?.permissions, canViewDashboard, canViewLeads, firstAllowedTab]);
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignLoading, setAssignLoading] = useState(false);
  const [meetingLoading, setMeetingLoading] = useState(false);
  const [momLoading, setMomLoading] = useState(false);
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [projectOptions, setProjectOptions] = useState([]);
  const [sourceOptions, setSourceOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState(LEAD_STATUSES);
  const [salesUsers, setSalesUsers] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // ── Filters ──────────────────────────────────────────────────────────────
  const EMPTY_FILTERS = { project: "", status: "", meeting: "", start_date: "", end_date: "", assigned_to: "" };
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  const setFilter = (key) => (e) => {
    const val = e.target.value;
    setFilters((prev) => {
      let nextFilters = { ...prev, [key]: val };
      if (key === "start_date" && nextFilters.end_date && val > nextFilters.end_date) {
        nextFilters.end_date = "";
      }
      if (key === "end_date" && nextFilters.start_date && val < nextFilters.start_date) {
        nextFilters.start_date = "";
      }
      return nextFilters;
    });
  };

  const buildFilters = () => {
    const f = {};
    if (filters.project) f.project = filters.project;
    if (filters.status) f.status = filters.status;
    if (filters.meeting !== "") f.meeting = filters.meeting;
    if (filters.start_date) f.start_date = filters.start_date;
    if (filters.end_date) f.end_date = filters.end_date;

    if (!canViewAllLeads && user?.id) {
      f.assigned_to = user.id;
    } else if (filters.assigned_to) {
      f.assigned_to = filters.assigned_to;
    }
    return f;
  };

  const handleApplyFilters = () => fetchLeads(buildFilters());

  const handleClearFilters = () => {
    setFilters(EMPTY_FILTERS);
    fetchLeads(!canViewAllLeads && user?.id ? { assigned_to: user.id } : {});
  };

  // ── Dashboard filters ─────────────────────────────────────────────────────
  const EMPTY_DASH_FILTERS = { project: "", start_date: "", end_date: "", assigned_to: "" };
  const [dashFilters, setDashFilters] = useState(EMPTY_DASH_FILTERS);

  const setDashFilter = (key) => (e) => {
    const val = e.target.value;
    setDashFilters((prev) => {
      let nextFilters = { ...prev, [key]: val };
      if (key === "start_date" && nextFilters.end_date && val > nextFilters.end_date) {
        nextFilters.end_date = "";
      }
      if (key === "end_date" && nextFilters.start_date && val < nextFilters.start_date) {
        nextFilters.start_date = "";
      }
      return nextFilters;
    });
  };

  const buildDashFilters = () => {
    const f = {};
    if (dashFilters.project) f.project = dashFilters.project;
    if (dashFilters.start_date) f.start_date = dashFilters.start_date;
    if (dashFilters.end_date) f.end_date = dashFilters.end_date;

    if (!canViewAllLeads && user?.id) {
      f.assigned_to = user.id;
    } else if (dashFilters.assigned_to) {
      f.assigned_to = dashFilters.assigned_to;
    }
    return f;
  };

  const handleApplyDashFilters = () => fetchDashboard(buildDashFilters());

  const handleClearDashFilters = () => {
    setDashFilters(EMPTY_DASH_FILTERS);
    fetchDashboard(!canViewAllLeads && user?.id ? { assigned_to: user.id } : {});
  };

  // Reset filters when tab changes
  useEffect(() => {
    setFilters(EMPTY_FILTERS);
    setDashFilters(EMPTY_DASH_FILTERS);
    setSearch("");
  }, [activeTab]);

  useEffect(() => {
    // On initial load and tab changes, always apply assigned_to filter for agents
    fetchLeads(!canViewAllLeads && user?.id ? { assigned_to: user.id } : {});
  }, [fetchLeads, canViewAllLeads, user?.id]);

  useEffect(() => {
    if (activeTab === "dashboard") {
      fetchDashboard(!canViewAllLeads && user?.id ? { assigned_to: user.id } : {});
    }
  }, [activeTab, fetchDashboard, canViewAllLeads, user?.id]);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [projects, sources, statuses] = await Promise.all([
          fetchLookupItems("projects"),
          fetchLookupItems("lead_sources"),
          fetchLookupItems("lead_statuses"),
        ]);

        if (projects?.length) {
          setProjectOptions(projects.map((item) => ({ value: item.value, label: item.label })));
        }
        if (sources?.length) {
          setSourceOptions(sources.map((item) => ({ value: item.value, label: item.label })));
        }
        if (statuses?.length) {
          setStatusOptions(statuses.map((item) => ({ value: item.value, label: item.label })));
        }
      } catch {
        // keep static fallbacks when lookup fetch fails
      }
    };
    loadLookups();

    // load sales users for assigned_to filter (users who have the crm_leads permission)
    fetchUsersWithRoles({ page: 1, limit: 200, permission_name: "crm_leads" })
      .then((res) => setSalesUsers(res.data || []))
      .catch(() => { });
  }, []);

  useHeaderContent(
    () => activeTab === "leads" ? (
      <>
        <CommonSearch
          placeholder="Search by name, phone, project..."
          value={search}
          onChange={(e) => setSearch(e.target.value.trimStart())}
        />
        {canCreateLead && (
          <button className={styles.addBtn} onClick={() => setAddOpen(true)}>
            Add Lead
          </button>
        )}
      </>
    ) : null,
    [activeTab, search, canCreateLead]
  );

  const filteredLeads = leads.filter((l) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      l.name?.toLowerCase().includes(q) ||
      l.email?.toLowerCase().includes(q) ||
      l.phone_number?.toLowerCase().includes(q) ||
      l.project?.toLowerCase().includes(q) ||
      l.source?.toLowerCase().includes(q)
    );
  });

  const [crmPage, setCrmPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  const paginatedLeads = React.useMemo(() => {
    const start = (crmPage - 1) * ITEMS_PER_PAGE;
    return filteredLeads.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredLeads, crmPage]);

  useEffect(() => {
    setCrmPage(1);
  }, [search, filters, activeTab]);

  const handleView = (id) => {
    setDetailOpen(true);
    fetchLeadById(id);
  };

  const handleAddLead = async (payload) => {
    setAddLoading(true);
    const ok = await addLead(payload);
    setAddLoading(false);
    if (ok) {
      await fetchLeads(buildFilters());
      await fetchDashboard(buildDashFilters());
    }
    return ok;
  };

  const handleStatusSubmit = async (status) => {
    if (!statusTarget) return;
    setStatusLoading(true);
    await changeLeadStatus(statusTarget.id, status);
    setStatusLoading(false);
    setStatusTarget(null);
    await fetchLeads(buildFilters());
    await fetchDashboard(buildDashFilters());
  };

  const handleAssignSubmit = async (leadId, userId) => {
    setAssignLoading(true);
    const ok = await reassignLead(leadId, userId);
    setAssignLoading(false);
    if (ok) {
      setAssignTarget(null);
      await fetchLeads(buildFilters());
      await fetchDashboard(buildDashFilters());
    }
  };

  const handleAddMeeting = async (leadId, payload) => {
    setMeetingLoading(true);
    const ok = await addMeeting(leadId, payload);
    setMeetingLoading(false);
    return ok;
  };

  const handleSaveMom = async (meetingId, mom) => {
    setMomLoading(true);
    const ok = await saveMeetingMom(meetingId, mom);
    setMomLoading(false);
    return ok;
  };

  const handleAddFollowUp = async (leadId, payload) => {
    setFollowUpLoading(true);
    const ok = await addFollowUp(leadId, payload);
    setFollowUpLoading(false);
    return ok;
  };

  const handleDeleteSubmit = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    const ok = await deleteLead(deleteTarget.id);
    setDeleteLoading(false);
    if (ok) {
      setDeleteTarget(null);
      await fetchLeads(buildFilters());
      await fetchDashboard(buildDashFilters());
    }
  };

  const [meetingTarget, setMeetingTarget] = useState(null);
  const [followUpTarget, setFollowUpTarget] = useState(null);

  const buildActions = () => {
    const actions = [
      { key: "view", label: "View Detail", icon: EyeIcon },
      { key: "update_status", label: "Update Status", icon: EditIcon },
      { key: "schedule_meeting", label: "Schedule Meeting", icon: EditIcon },
      { key: "add_followup", label: "Add Follow-up", icon: EditIcon },
    ];
    if (canAssignLead) {
      actions.splice(2, 0, { key: "assign", label: "Assign Agent", icon: AssignIcon });
    }
    if (canDeleteLead) {
      actions.push({ key: "delete", label: "Delete", icon: DeleteIcon });
    }
    return actions;
  };

  const handleAction = (key, lead) => {
    if (key === "view") handleView(lead.id);
    if (key === "update_status") setStatusTarget(lead);
    if (key === "assign") setAssignTarget(lead);
    if (key === "schedule_meeting") setMeetingTarget(lead);
    if (key === "add_followup") setFollowUpTarget(lead);
    if (key === "delete") setDeleteTarget(lead);
  };

  // Recharts custom tooltips
  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className={styles.customTooltip}>
          <p className={styles.tooltipLabel} style={{ color: payload[0].payload.color }}>
            {payload[0].name}
          </p>
          <p className={styles.tooltipValue}>{payload[0].value} Leads</p>
        </div>
      );
    }
    return null;
  };

  const CustomBarTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className={styles.customTooltip}>
          <p className={styles.tooltipLabel}>{payload[0].name}</p>
          <p className={styles.tooltipValue} style={{ color: "var(--primary)" }}>{payload[0].value} Leads</p>
        </div>
      );
    }
    return null;
  };

  // Prepare chart data
  const getStatusChartData = () => {
    if (!dashboard?.leads_by_status) return [];
    return Object.entries(dashboard.leads_by_status).map(([status, count]) => {
      const statusObj = statusOptions.find((s) => s.value === status);
      return {
        name: statusObj?.label || status,
        value: count,
        color: STATUS_COLORS[status] || "#64748b",
      };
    });
  };

  const getSourceChartData = () => {
    if (!dashboard?.leads_by_source) return [];
    return Object.entries(dashboard.leads_by_source).map(([source, count]) => ({
      name: source,
      value: count,
    }));
  };

  const getProjectChartData = () => {
    if (!dashboard?.leads_by_project) return [];
    return Object.entries(dashboard.leads_by_project).map(([project, count]) => ({
      name: project,
      value: count,
    }));
  };

  // Calculations for KPI Cards
  const totalLeads = dashboard?.total_leads || 0;
  const wonLeads = dashboard?.leads_by_status?.WON || 0;
  const inPipeline = totalLeads - wonLeads - (dashboard?.leads_by_status?.LOST || 0);
  const conversionRate = totalLeads > 0 ? ((wonLeads / totalLeads) * 100).toFixed(1) : "0.0";

  const statusData = getStatusChartData();
  const sourceData = getSourceChartData();
  const projectData = getProjectChartData();

  const hasStatusData = statusData.length > 0 && statusData.some(d => d.value > 0);
  const hasSourceData = sourceData.length > 0 && sourceData.some(d => d.value > 0);
  const hasProjectData = projectData.length > 0 && projectData.some(d => d.value > 0);

  return (
    <div className={styles.crmPage}>
      {/* ── Leads tab ── */}
      {activeTab === "leads" && canViewLeads && (
        <div className={styles.leadsTabContent}>
          <div className={styles.filtersBar}>
            <label className={styles.filterLabel}>
              Project
              <select
                className={styles.filterSelect}
                value={filters.project}
                onChange={setFilter("project")}
              >
                <option value="">All Projects</option>
                {projectOptions.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </label>
            <label className={styles.filterLabel}>
              Status
              <select
                className={styles.filterSelect}
                value={filters.status}
                onChange={setFilter("status")}
              >
                <option value="">All Statuses</option>
                {statusOptions.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </label>
            <label className={styles.filterLabel}>
              Meeting
              <select
                className={styles.filterSelect}
                value={filters.meeting}
                onChange={setFilter("meeting")}
              >
                <option value="">Any</option>
                <option value="true">Has Meeting</option>
                <option value="false">No Meeting</option>
              </select>
            </label>
            <label className={styles.filterLabel}>
              Start Date
              <input
                type="date"
                className={styles.filterInput}
                value={filters.start_date}
                max={filters.end_date || undefined}
                onChange={setFilter("start_date")}
              />
            </label>
            <label className={styles.filterLabel}>
              End Date
              <input
                type="date"
                className={styles.filterInput}
                value={filters.end_date}
                min={filters.start_date || undefined}
                onChange={setFilter("end_date")}
              />
            </label>
            {canViewAllLeads && (
              <label className={styles.filterLabel}>
                Assigned To
                <select
                  className={styles.filterSelect}
                  value={filters.assigned_to}
                  onChange={setFilter("assigned_to")}
                >
                  <option value="">All Agents</option>
                  {salesUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {`${u.first_name} ${u.last_name}`.trim() || u.email}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className={styles.applyBtn} onClick={handleApplyFilters}>Apply</button>
            <button className={styles.clearBtn} onClick={handleClearFilters}>Clear</button>
          </div>
          <div className={styles.tableArea}>
            <CommonTable
              columns={LEAD_COLS}
              loading={leadsLoading}
              emptyMessage="No leads found"
              emptyDescription="Add your first lead using the Add Lead button."
              rows={paginatedLeads.map((lead, idx) => [
                (crmPage - 1) * ITEMS_PER_PAGE + idx + 1,
                <div key={`n-${lead.id}`} className={styles.nameCell}>
                  <div className={styles.avatar} style={{ background: STATUS_COLORS[lead.status] || "var(--primary)" }}>
                    {(lead.name?.[0] || "L").toUpperCase()}
                  </div>
                  <div className={styles.nameInfo}>
                    <span className={styles.primaryName}>{lead.name}</span>
                    <span className={styles.subEmail}>{lead.email || "No Email"}</span>
                  </div>
                </div>,
                <PhoneCallLink key={`p-${lead.id}`} phoneNumber={lead.phone_number} mask={true} />,
                <span key={`src-${lead.id}`} className={styles.sourceBadge}>{lead.source}</span>,
                <div key={`proj-${lead.id}`} className={styles.projectCell}>
                  <span>{lead.project || "—"}</span>
                </div>,
                <span
                  key={`st-${lead.id}`}
                  className={`${styles.statusBadge} ${styles[lead.status]} ${styles.statusBadgeClickable}`}
                  style={{
                    borderLeft: `3px solid ${STATUS_COLORS[lead.status] || "var(--text-muted)"}`,
                    background: `${STATUS_COLORS[lead.status] + "2a"}`
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setStatusTarget(lead);
                  }}
                >
                  {statusOptions.find((s) => s.value === lead.status)?.label || lead.status}
                </span>,
                lead.created_at ? new Date(lead.created_at).toLocaleDateString("en-GB", { month: "short", day: "numeric", year: "numeric" }) : "—",
                <Dropdown
                  key={`d-${lead.id}`}
                  actions={buildActions()}
                  onSelect={(key) => handleAction(key, lead)}
                />,
              ])}
            />
          </div>
          {filteredLeads.length > ITEMS_PER_PAGE && (
            <div className={styles.paginationWrapper}>
              <PagePagination
                currentPage={crmPage}
                totalPages={Math.ceil(filteredLeads.length / ITEMS_PER_PAGE)}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={filteredLeads.length}
                onPageChange={setCrmPage}
              />
            </div>
          )}
        </div>
      )}

      {/* ── Dashboard tab ── */}
      {activeTab === "dashboard" && canViewDashboard && (
        <div className={styles.dashboardContent}>
          {/* Dashboard filters */}
          <div className={styles.filtersBar}>
            <label className={styles.filterLabel}>
              Project
              <select className={styles.filterSelect} value={dashFilters.project} onChange={setDashFilter("project")}>
                <option value="">All Projects</option>
                {projectOptions.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </label>
            <label className={styles.filterLabel}>
              Start Date
              <input
                type="date"
                className={styles.filterInput}
                value={dashFilters.start_date}
                max={dashFilters.end_date || undefined}
                onChange={setDashFilter("start_date")}
              />
            </label>
            <label className={styles.filterLabel}>
              End Date
              <input
                type="date"
                className={styles.filterInput}
                value={dashFilters.end_date}
                min={dashFilters.start_date || undefined}
                onChange={setDashFilter("end_date")}
              />
            </label>
            {canViewAllLeads && (
              <label className={styles.filterLabel}>
                Assigned To
                <select
                  className={styles.filterSelect}
                  value={dashFilters.assigned_to}
                  onChange={setDashFilter("assigned_to")}
                >
                  <option value="">All Agents</option>
                  {salesUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {`${u.first_name} ${u.last_name}`.trim() || u.email}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className={styles.applyBtn} onClick={handleApplyDashFilters}>Apply</button>
            <button className={styles.clearBtn} onClick={handleClearDashFilters}>Clear</button>
          </div>
          {dashboardLoading ? (
            <div className={styles.dashboardLoadingWrapper}>
              <div className={styles.shimmerGrid}>
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className={styles.shimmerCard} />
                ))}
              </div>
              <div className={styles.shimmerBody}>
                <div className={styles.shimmerMain} />
                <div className={styles.shimmerMain} />
                <div className={styles.shimmerMain} />
              </div>
            </div>
          ) : !dashboard ? (
            <div className={styles.noDashboardData}>
              <AlertCircle size={48} style={{ color: "var(--text-muted)" }} />
              <h3>Dashboard Unavailable</h3>
              <p>Could not fetch CRM analytics. Please try again later.</p>
            </div>
          ) : (
            <div className={styles.dashboardWorkspace}>

              {/* Main Content Area */}
              <div className={styles.dashboardMain}>

                {/* 4 Premium KPIs */}
                <div className={styles.dashboardKpis}>
                  <MetricCard title="Total Leads" value={totalLeads} sub="Total processed pipeline" type="total" icon={Users} />
                  <MetricCard title="Won Deals" value={wonLeads} sub="Successfully converted" type="total" icon={Award} />
                  <MetricCard title="Active Pipeline" value={inPipeline} sub="Currently in progress" type="total" icon={Target} />
                </div>

                {/* Grid of 3 Beautiful Charts */}
                <div className={styles.chartsGrid}>
                  {/* Leads by Status Donut */}
                  <div className={styles.chartContainer}>
                    <div className={styles.chartHeaderBlock}>
                      <PieIcon size={18} />
                      <div>
                        <h4>Status Distribution</h4>
                        <p>Current state of all pipeline leads</p>
                      </div>
                    </div>
                    <div className={styles.chartCanvas} style={{ height: 260 }}>
                      {hasStatusData ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={statusData}
                              cx="50%"
                              cy="50%"
                              innerRadius={65}
                              cornerRadius={5}
                              outerRadius={100}
                              dataKey="value"
                              stroke="#000000"
                              strokeWidth={2.5}
                            >
                              {statusData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} stroke="#000000" strokeWidth={2.5} />
                              ))}
                            </Pie>
                            <Tooltip content={<CustomPieTooltip />} />
                            <Legend
                              verticalAlign="bottom"
                              height={36}
                              iconSize={9}
                              iconType="circle"
                              formatter={(value) => (
                                <span style={{ fontSize: 11, fontWeight: 600, color: "#A1A1AA" }}>{value}</span>
                              )}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className={styles.emptyChartState}>
                          <PieIcon size={32} />
                          <span>No status data available</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Leads by Project Column */}
                  <div className={styles.chartContainer} >
                    <div className={styles.chartHeaderBlock}>
                      <Layers size={18} />
                      <div>
                        <h4>Product Interest Level</h4>
                        <p>Breakdown of leads based on interest in Lunar Wolf tools</p>
                      </div>
                    </div>
                    <div className={styles.chartCanvas} style={{ height: 260 }}>
                      {hasProjectData ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={projectData} margin={{ top: 15, right: 10, left: -20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222222" vertical={false} />
                            <XAxis dataKey="name" fontSize={11} stroke="#A1A1AA" tickLine={false} axisLine={false} />
                            <YAxis fontSize={11} stroke="#A1A1AA" tickLine={false} axisLine={false} allowDecimals={false} />
                            <Tooltip content={<CustomBarTooltip />} />
                            <Bar dataKey="value" fill="url(#projectGrad)" radius={[6, 6, 0, 0]} maxBarSize={80}>
                              {projectData.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill="url(#projectGrad)" />
                              ))}
                            </Bar>
                            <defs>
                              <linearGradient id="projectGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--primary-hover)" stopOpacity={0.9} />
                                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.6} />
                              </linearGradient>
                            </defs>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className={styles.emptyChartState}>
                          <Layers size={32} />
                          <span>No product interest data available</span>
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Leads by Source Bar */}
                  <div className={styles.chartContainer}>
                    <div className={styles.chartHeaderBlock}>
                      <BarChart2 size={18} />
                      <div>
                        <h4>Lead Acquisition Source</h4>
                        <p>Marketing channels drive performance</p>
                      </div>
                    </div>
                    <div className={styles.chartCanvas} style={{ height: 260 }}>
                      {hasSourceData ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={sourceData} layout="vertical" margin={{ left: -10, right: 10, top: 10, bottom: 5 }}>
                            <XAxis type="number" fontSize={11} stroke="#64748b" tickLine={false} axisLine={false} />
                            <YAxis dataKey="name" type="category" fontSize={11} stroke="#64748b" tickLine={false} axisLine={false} width={80} />
                            <Tooltip content={<CustomBarTooltip />} />
                            <Bar dataKey="value" fill="var(--primary)" radius={[0, 6, 6, 0]}>
                              {sourceData.map((entry, idx) => (
                                <Cell key={`cell-${idx}`} fill="url(#sourceGrad)" />
                              ))}
                            </Bar>
                            <defs>
                              <linearGradient id="sourceGrad" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#3b82f6" />
                                <stop offset="100%" stopColor="#06b6d4" />
                              </linearGradient>
                            </defs>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className={styles.emptyChartState}>
                          <BarChart2 size={32} />
                          <span>No acquisition source data available</span>
                        </div>
                      )}
                    </div>
                  </div>



                </div>

              </div>

            </div>
          )}
        </div>
      )}

      {/* ── Modals ── */}
      {addOpen && (
        <LeadFormModal
          onClose={() => setAddOpen(false)}
          onSubmit={handleAddLead}
          isLoading={addLoading}
          sourceOptions={sourceOptions}
          projectOptions={projectOptions}
        />
      )}

      {detailOpen && (
        <LeadDetailModal
          data={selectedLead}
          loading={detailLoading}
          onClose={() => { setDetailOpen(false); clearSelectedLead(); }}
          onAddMeeting={handleAddMeeting}
          onSaveMom={handleSaveMom}
          onAddFollowUp={handleAddFollowUp}
          onUpdateStatus={async (id, status) => {
            setStatusLoading(true);
            await changeLeadStatus(id, status);
            setStatusLoading(false);
            await fetchDashboard(buildDashFilters());
          }}
          onAssign={async (id, userId) => { setAssignLoading(true); await reassignLead(id, userId); setAssignLoading(false); }}
          meetingLoading={meetingLoading}
          momLoading={momLoading}
          followUpLoading={followUpLoading}
          statusLoading={statusLoading}
          assignLoading={assignLoading}
          statusOptions={statusOptions}
          canAssignLead={canAssignLead}
        />
      )}

      {statusTarget && (
        <UpdateLeadStatusModal
          lead={statusTarget}
          onClose={() => setStatusTarget(null)}
          onSubmit={handleStatusSubmit}
          isLoading={statusLoading}
          statusOptions={statusOptions}
        />
      )}

      {assignTarget && (
        <AssignLeadModal
          lead={assignTarget}
          onClose={() => setAssignTarget(null)}
          onSubmit={(userId) => handleAssignSubmit(assignTarget.id, userId)}
          isLoading={assignLoading}
        />
      )}

      {meetingTarget && (
        <MeetingFormModal
          lead={meetingTarget}
          onClose={() => setMeetingTarget(null)}
          onSubmit={handleAddMeeting}
          isLoading={meetingLoading}
        />
      )}

      {followUpTarget && (
        <FollowUpFormModal
          lead={followUpTarget}
          onClose={() => setFollowUpTarget(null)}
          onSubmit={handleAddFollowUp}
          isLoading={followUpLoading}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          title="Delete Lead"
          description={`Are you sure you want to delete lead "${deleteTarget.name || "this lead"}"? This action cannot be undone.`}
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteSubmit}
          isLoading={deleteLoading}
        />
      )}


    </div>
  );
}

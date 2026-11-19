"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import styles from "./dashboard.module.scss";
import { fetchDashboardData } from "@/api/supabaseDashboard";
import { getAdminDashboardDataApi } from "@/api/dashboard";
import { fetchUsersFromSupabase } from "@/api/supabaseUsers";
import { fetchAllRoles } from "@/api/supabaseRoles";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { maskPhoneNumber } from "@/utils/exportHelpers";
import { getNumberMaskingSetting, isAdminOrSuperAdminRole } from "@/utils/numberMaskingHelper";
import SalesmanDashboard from "./SalesmanDashboard";
import EmployeeHrmsDashboard from "./EmployeeHrmsDashboard";
import MetricCard from "@/components/metricCard";
import PhoneCallLink from "@/components/PhoneCallLink";
import CountrySelect from "@/components/countrySelect";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import {
  Users,
  CheckCircle,
  Clock,
  CreditCard,
  MessageSquare,
  ChevronRight,
  TrendingUp,
  Layers,
  UserPlus,
  Share2,
  ZapOff,
  Sparkles,
  Coins,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import CommonTable from "@/components/commonTable";

export default function DashboardPage() {
  const router = useRouter();
  const authState = useSelector((state) => state.auth);
  const user = authState?.user;
  const userPermissions = authState?.permissions;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedRole, setSelectedRole] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [allRoles, setAllRoles] = useState([]);
  const [isNumberMasking, setIsNumberMasking] = useState(true);

  const userRole = (
    user?.roles?.name ||
    user?.role_name ||
    user?.role?.name ||
    (typeof user?.role === "string" ? user?.role : "") ||
    authState?.allRoles?.[user?.role_id] ||
    ""
  ).toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";

  // Check Number Masking setting (Admin/Super Admin always see full numbers)
  useEffect(() => {
    getNumberMaskingSetting(userRole)
      .then((maskingEnabled) => setIsNumberMasking(maskingEnabled))
      .catch(() => setIsNumberMasking(true));
  }, [userRole]);

  const hasAdminPerm = userPermissions && userPermissions.includes("view_admin_dashboard");
  const hasSalesPerm = userPermissions && userPermissions.includes("view_sales_dashboard");
  const hasEmpPerm = userPermissions && userPermissions.includes("view_employee_dashboard");

  const hasAnyExplicit = hasAdminPerm || hasSalesPerm || hasEmpPerm;

  const hasAdmin = hasNoRestrictions || hasAdminPerm || (!hasAnyExplicit && userPermissions && (
    userPermissions.includes("user") ||
    userPermissions.includes("setting") ||
    userPermissions.includes("manage_attendance") ||
    userPermissions.includes("manage_leaves") ||
    userPermissions.includes("manage_salary") ||
    userPermissions.includes("view_all_leads")
  ));

  const hasSales = hasSalesPerm || (!hasAnyExplicit && userPermissions && (
    userPermissions.includes("crm") ||
    userPermissions.includes("crm_dashboard") ||
    userPermissions.includes("crm_leads")
  ));

  const hasEmp = hasEmpPerm || !hasAnyExplicit;

  const [activeView, setActiveView] = useState("");

  useEffect(() => {
    if (userPermissions !== null) {
      if (hasAdmin) setActiveView("admin");
    }
  }, [userPermissions, hasAdmin]);

  const views = useMemo(() => {
    const list = [];
    if (hasAdmin) list.push({ id: "admin", label: "Admin Dashboard" });
    return list;
  }, [hasAdmin]);

  // Inject Country Filter in top header actions
  useHeaderContent(
    () => (
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <CountrySelect
          value={selectedCountry}
          onChange={(val) => setSelectedCountry(val)}
          placeholder="Filter by Country"
          valueType="name"
        />
      </div>
    ),
    [selectedCountry]
  );

  useEffect(() => {
    if (activeView !== "admin") return;
    fetchAllRoles()
      .then(setAllRoles)
      .catch((err) => console.error("Failed to load roles for dashboard:", err));
  }, [activeView]);

  useEffect(() => {
    if (activeView !== "admin") return;
    async function loadDashboard() {
      try {
        setLoading(true);
        const res = await fetchDashboardData(selectedRole || null, selectedCountry || null);
        setData(res);
      } catch (err) {
        console.error("Dashboard error:", err);
        setError(err.message || "Failed to load dashboard metrics");
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, [activeView, selectedRole, selectedCountry]);

  const renderTabs = () => {
    if (views.length <= 1) return null;
    return (
      <div
        style={{
          display: "flex",
          gap: "8px",
          marginBottom: "20px",
          background: "#fff",
          padding: "6px",
          borderRadius: "8px",
          border: "1px solid rgba(18, 18, 18, 0.08)",
          width: "fit-content",
        }}
      >
        {views.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setActiveView(v.id)}
            style={{
              padding: "8px 16px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: "600",
              border: "none",
              cursor: "pointer",
              transition: "all 0.2s ease-in-out",
              backgroundColor: activeView === v.id ? "var(--primary)" : "transparent",
              color: activeView === v.id ? "#fff" : "#475569",
            }}
          >
            {v.label}
          </button>
        ))}
      </div>
    );
  };

  // If userPermissions is not loaded yet or view is not initialized, wait
  if (userPermissions === null || (views.length > 0 && !activeView)) {
    return (
      <div className={styles.dashboardPage}>
        <div className={styles.metricsGrid}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={styles.metricCard}>
              <div className={styles.skeletonBlock} style={{ width: "40%", height: 16 }} />
              <div className={styles.skeletonBlock} style={{ width: "60%", height: 32, marginTop: 12 }} />
              <div className={styles.skeletonBlock} style={{ width: "80%", height: 12, marginTop: 12 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // If user is salesman, render salesman dashboard
  if (activeView === "sales" && user?.id) {
    return <SalesmanDashboard userId={user.id}>{renderTabs()}</SalesmanDashboard>;
  }

  // If user is employee, render individual HRMS dashboard
  if (activeView === "employee" && user?.id) {
    return <EmployeeHrmsDashboard userId={user.id}>{renderTabs()}</EmployeeHrmsDashboard>;
  }

  // If user is not authorized to view any dashboard views, show access denied
  if (views.length === 0) {
    return (
      <div className={styles.dashboardPage} style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <div style={{ textAlign: "center", padding: "40px 20px", background: "#0a0a0a", borderRadius: "12px", border: "1px solid #222222", maxWidth: "440px", boxShadow: "0 4px 20px rgba(0, 0, 0, 0.8)" }}>
          <div style={{ color: "#ef4444", fontSize: "40px", marginBottom: "16px" }}>⚠️</div>
          <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#FFFFFF", margin: "0 0 8px 0" }}>Access Denied</h2>
          <p style={{ fontSize: "14px", color: "#A1A1AA", margin: "0", lineHeight: "1.5" }}>
            You do not have permission to view any dashboard views. Please contact your system administrator to assign a dashboard to your role.
          </p>
        </div>
      </div>
    );
  }




  if (loading) {
    return (
      <div className={styles.dashboardPage}>
        <div className={styles.metricsGrid}>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={styles.metricCard}>
              <div className={styles.skeletonBlock} style={{ width: "40%", height: 16 }} />
              <div className={styles.skeletonBlock} style={{ width: "60%", height: 32, marginTop: 12 }} />
              <div className={styles.skeletonBlock} style={{ width: "80%", height: 12, marginTop: 12 }} />
            </div>
          ))}
        </div>

        <div className={styles.chartsSection}>
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonBlock} style={{ width: "30%", height: 20 }} />
            <div className={styles.skeletonBlock} style={{ width: "100%", height: 200, marginTop: 24 }} />
          </div>
          <div className={styles.skeletonCard}>
            <div className={styles.skeletonBlock} style={{ width: "40%", height: 20 }} />
            <div className={styles.skeletonBlock} style={{ width: "100%", height: 200, marginTop: 24 }} />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.dashboardPage}>
        <div style={{ padding: "60px 0", textAlign: "center", color: "#dc2626" }}>
          <h2 style={{ fontSize: 20, fontWeight: 800 }}>Error Loading Dashboard</h2>
          <p style={{ marginTop: 8, fontSize: 14, color: "var(--text-muted)" }}>{error}</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 18,
              background: "linear-gradient(135deg, #20DF9A 0%, #18C98B 50%, #129A6A 100%)",
              color: "#000000",
              fontWeight: 800,
              border: "1px solid #20DF9A",
              padding: "10px 24px",
              borderRadius: "10px",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(24, 201, 139, 0.4)"
            }}
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const { stats, recentUsers, registrationTrend, approvalBreakdown, roleBreakdown, sourceBreakdown } = data;

  const hasApprovalData = Array.isArray(approvalBreakdown) && approvalBreakdown.length > 0 && approvalBreakdown.some(d => d.value > 0);
  const hasRoleData = Array.isArray(roleBreakdown) && roleBreakdown.length > 0 && roleBreakdown.some(d => d.value > 0);
  const hasRegistrationTrendData = Array.isArray(registrationTrend) && registrationTrend.length > 0 && registrationTrend.some(d => d["New Users"] > 0);

  const directCount = stats.directRegistrations || 0;
  const referralCount = stats.referralRegistrations || 0;
  const SOURCE_COLORS = ["#18C98B", "#129A6A", "#20DF9A", "#059669", "#10b981", "#34d399"];
  const registrationSourceBreakdown = (
    Array.isArray(sourceBreakdown) && sourceBreakdown.length > 0
      ? sourceBreakdown.map((item, idx) => ({
          ...item,
          color:
            item.name?.toLowerCase() === "direct"
              ? "#18C98B"
              : item.name?.toLowerCase() === "referral"
              ? "#129A6A"
              : item.color && !item.color.startsWith("#2563") && !item.color.startsWith("#3b82")
              ? item.color
              : SOURCE_COLORS[idx % SOURCE_COLORS.length],
        }))
      : [
          { name: "Direct", value: directCount, color: "#18C98B" },
          { name: "Referral", value: referralCount, color: "#129A6A" },
        ]
  ).filter((item) => item.value > 0);

  if (registrationSourceBreakdown.length === 0) {
    registrationSourceBreakdown.push({ name: "No Data", value: 1, color: "#222222" });
  }
  const hasSourceData = registrationSourceBreakdown.some(item => item.name !== "No Data" && item.value > 0);

  // Premium colors
  const STATUS_COLORS = {
    Approved: "#10b981", // Emerald
    Pending: "#F59E0B",  // Amber
    Rejected: "#EF4444", // Coral Red
  };

  const handleCardExportExcel = async (filterKey, title) => {
    const toastId = toast.loading(`Preparing Excel export for ${title}...`);
    try {
      const res = await fetchUsersFromSupabase({
        page: 1,
        limit: 10000,
        credit_utilization: filterKey || undefined,
      });

      const matchedUsers = res.data || [];
      if (matchedUsers.length === 0) {
        toast.error(`No users found for ${title}.`, { id: toastId });
        return;
      }

      const canExportPhone = isAdminOrSuperAdminRole(userRole);
      const rows = matchedUsers.map((u, index) => ({
        "Sr No.": index + 1,
        "First Name": u.first_name || "",
        "Last Name": u.last_name || "",
        "Email": u.email || "",
        "Phone": canExportPhone ? (u.phone_number || "—") : "—",
        "Status": u.is_active ? "Active" : "Inactive",
        "Approval": u.approval_status || "Approved",
        "Remaining Credits": u.available_credits ?? 0,
        "Total Credits": u.total_credits ?? 0,
        "Used Credits": u.used_credits ?? 0,
        "UTM Source": u.utm_source || "",
        "UTM Medium": u.utm_medium || "",
        "UTM Campaign": u.utm_campaign || "",
        "UTM ID": u.utm_id || "",
        "UTM Term": u.utm_term || "",
        "UTM Content": u.utm_content || "",
        "Joined Date": u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB") : "",
      }));

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

      const maxLens = {};
      rows.forEach((row) => {
        Object.keys(row).forEach((col) => {
          const valStr = String(row[col] ?? "");
          maxLens[col] = Math.max(maxLens[col] || col.length, valStr.length);
        });
      });
      worksheet["!cols"] = Object.keys(maxLens).map((col) => ({ wch: maxLens[col] + 3 }));

      const fileName = `${title.toLowerCase().replace(/\s+/g, "_")}_list.xlsx`;
      XLSX.writeFile(workbook, fileName);
      toast.success(`${title} Excel list exported successfully!`, { id: toastId });
    } catch (err) {
      console.error("Dashboard card Excel export error:", err);
      toast.error(`Failed to export ${title} Excel list.`, { id: toastId });
    }
  };

  const handleCardExportPDF = async (filterKey, title) => {
    const toastId = toast.loading(`Preparing PDF report for ${title}...`);
    try {
      const res = await fetchUsersFromSupabase({
        page: 1,
        limit: 10000,
        credit_utilization: filterKey || undefined,
      });

      const matchedUsers = res.data || [];
      if (matchedUsers.length === 0) {
        toast.error(`No users found for ${title}.`, { id: toastId });
        return;
      }

      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ orientation: "landscape" });

      // Title & Header styling
      doc.setFontSize(18);
      doc.setTextColor(30, 58, 138);
      doc.text(`${title} - User Directory Report`, 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Total Records: ${matchedUsers.length} | Generated on ${new Date().toLocaleDateString("en-GB")}`, 14, 26);

      const tableHeaders = [
        ["Sr No.", "Name", "Email", "Phone", "Status", "Available Credits", "Total Credits", "Used Credits", "UTM Source", "UTM Medium", "UTM Campaign", "UTM ID", "UTM Term", "UTM Content", "Joined Date"]
      ];

      const canExportPhone = isAdminOrSuperAdminRole(userRole);
      const tableRows = matchedUsers.map((u, idx) => [
        idx + 1,
        `${u.first_name || ""} ${u.last_name || ""}`.trim() || "—",
        u.email || "—",
        canExportPhone ? (u.phone_number || "—") : "—",
        u.is_active ? "Active" : "Inactive",
        u.available_credits ?? 0,
        u.total_credits ?? 0,
        u.used_credits ?? 0,
        u.utm_source || "—",
        u.utm_medium || "—",
        u.utm_campaign || "—",
        u.utm_id || "—",
        u.utm_term || "—",
        u.utm_content || "—",
        u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB") : "—",
      ]);

      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 32,
        theme: "striped",
        headStyles: {
          fillColor: [37, 99, 235],
          textColor: 255,
          fontStyle: "bold",
          fontSize: 9,
        },
        bodyStyles: {
          fontSize: 8.5,
          textColor: [51, 65, 85],
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252],
        },
      });

      const fileName = `${title.toLowerCase().replace(/\s+/g, "_")}_report.pdf`;
      doc.save(fileName);
      toast.success(`${title} PDF report exported successfully!`, { id: toastId });
    } catch (err) {
      console.error("Dashboard card PDF export error:", err);
      toast.error(`Failed to export ${title} PDF.`, { id: toastId });
    }
  };

  const cards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      sub: "Registered user accounts",
      type: "primary",
      icon: Users,
      route: "/user",
      filterKey: "",
    },
    {
      title: "Active Users",
      value: stats.activeUsers,
      sub: `${((stats.activeUsers / (stats.totalUsers || 1)) * 100).toFixed(0)}% account activity rate`,
      type: "success",
      icon: CheckCircle,
      route: "/user",
      filterKey: "",
    },
    {
      title: "Direct Registrations",
      value: stats.directRegistrations || 0,
      sub: "Users registered directly",
      type: "info",
      icon: UserPlus,
      route: "/user?filter=direct",
      filterKey: "direct",
    },
    {
      title: "Referral Registrations",
      value: stats.referralRegistrations || 0,
      sub: "Users registered via referral",
      type: "secondary",
      icon: Share2,
      route: "/user?filter=referral",
      filterKey: "referral",
    },
    {
      title: "Utilized Credited Users",
      value: stats.utilizedCreditsUsers || 0,
      sub: "Users who utilized credited amount",
      type: "warning",
      icon: CreditCard,
      route: "/user?filter=utilized",
      filterKey: "utilized",
    },
    {
      title: "Unutilized Credited Users",
      value: stats.unutilizedCreditedUsers ?? stats.unused_credited_users ?? 0,
      sub: "Users with credit but no usage",
      type: "info",
      icon: Clock,
      route: "/user?filter=unused",
      filterKey: "unused",
    },
    {
      title: "Zero Credit Users",
      value: stats.zeroCreditUsers ?? stats.zero_credit_users ?? 0,
      sub: "Users with 0 available credits",
      type: "danger",
      icon: ZapOff,
      route: "/user?filter=zero_credit",
      filterKey: "zero_credit",
    },
    {
      title: "Exhausted Credit Users",
      value: stats.exhaustedCreditsUsers || 0,
      sub: "Users with 0 remaining credits",
      type: "danger",
      icon: ZapOff,
      route: "/user?filter=exhausted",
      filterKey: "exhausted",
    },
    // {
    //   title: "Newera Popup Credit Users",
    //   value: stats.neweraPopupCreditUsers ?? stats.newera_popup_credit_users ?? stats.neweraPopupCreditIncreases ?? 0,
    //   sub: "Credits increased via Newera popup",
    //   type: "primary",
    //   icon: Sparkles,
    //   route: "/user?filter=newera_popup",
    //   filterKey: "newera_popup",
    // },
    {
      title: "Deposit Credit Users",
      value: stats.depositCreditUsers ?? stats.deposit_credit_users ?? 0,
      sub: "Users with deposit credits",
      type: "info",
      icon: Coins,
      route: "/user?filter=deposit_credit",
      filterKey: "deposit_credit",
    },
    {
      title: "Lots Fetched Credit Users",
      value: stats.lotsFetchedCreditUsers ?? stats.lots_fetched_credit_users ?? 0,
      sub: "Users with lots fetched credits",
      type: "secondary",
      icon: Layers,
      route: "/user?filter=lots_fetched",
      filterKey: "lots_fetched",
    },
  ];

  // Custom tooltips for Recharts
  const CustomAreaTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className={styles.customTooltip}>
          <p className={styles.tooltipLabel}>{label}</p>
          <p className={styles.tooltipValue} style={{ color: "var(--primary)" }}>{payload[0].value} New Signups</p>
        </div>
      );
    }
    return null;
  };

  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className={styles.customTooltip}>
          <p className={styles.tooltipLabel} style={{ color: payload[0].payload.color }}>
            {payload[0].name}
          </p>
          <p className={styles.tooltipValue}>{payload[0].value} Users</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className={styles.dashboardPage}>
      {renderTabs()}
      {/* Metrics Grid */}
      <div className={styles.metricsGrid}>
        {cards.map((card, idx) => (
          <MetricCard
            key={idx}
            title={card.title}
            value={card.value}
            sub={card.sub}
            type={card.type}
            icon={card.icon}
            onClick={() => router.push(card.route)}
            onExportPDF={() => handleCardExportPDF(card.filterKey, card.title)}
            onExportExcel={() => handleCardExportExcel(card.filterKey, card.title)}
          />
        ))}
      </div>

      {/* Charts Grid */}
      <div className={styles.chartsSection}>
        {/* Registration Source donut chart */}
        <div className={styles.chartCard}>
          <div className={styles.chartHeader}>
            <div className={styles.chartTitleBlock}>
              <UserPlus size={24} />
              <div>
                <h3>Registration Source</h3>
                <p>Direct vs Referral registrations breakdown</p>
              </div>
            </div>
          </div>
          <div className={styles.chartWrapper} style={{ height: 200 }}>
            {hasSourceData ? (
              <ResponsiveContainer width="100%" height="100%" >
                <PieChart>
                  <Pie
                    data={registrationSourceBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    cornerRadius={5}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="#000000"
                    strokeWidth={2.5}
                  >
                    {registrationSourceBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#000000" strokeWidth={2.5} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomPieTooltip />} />
                  <Legend
                    verticalAlign="bottom"
                    height={30}
                    iconSize={9}
                    iconType="circle"
                    formatter={(value) => (
                      <span style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8" }}>{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className={styles.emptyChartState}>
                <UserPlus size={32} />
                <span>No registration source data available</span>
              </div>
            )}
          </div>
        </div>

 
        <div className={`${styles.chartCard} ${styles.trendCard}`}>
          <div className={styles.chartHeader}>
            <div className={styles.chartTitleBlock}>
              <TrendingUp size={18} />
              <div>
                <h3>Registration Trend</h3>
                <p>Daily user signups over the last 7 days</p>
              </div>
            </div>
          </div>
          <div className={styles.chartWrapper}>
            {hasRegistrationTrendData ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={registrationTrend} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#18C98B" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#18C98B" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" vertical={false} />
                  <XAxis dataKey="date" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomAreaTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="New Users"
                    stroke="#18C98B"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorUsers)"
                    dot={{ fill: "#FFFFFF", stroke: "#18C98B", strokeWidth: 2, r: 4 }}
                    activeDot={{ fill: "#FFFFFF", stroke: "#18C98B", strokeWidth: 3, r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className={styles.emptyChartState}>
                <TrendingUp size={32} />
                <span>No registration trend data available</span>
              </div>
            )}
          </div>
        </div>



      </div>

      {/* Recent Registrations Table */}
      <div className={styles.recentSection}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTitleBlock}>
            <Layers size={18} />
            <h3>Recent User Registrations</h3>
          </div>
          <button className={styles.viewAllBtn} onClick={() => router.push("/user")}>
            <span>Manage All Users</span> <ChevronRight size={14} />
          </button>
        </div>
        <CommonTable
          columns={["User Information", "Phone Number", "Role", "Joined Date", "Approval Status"]}
          rows={recentUsers.map((user) => [
            <div className={styles.userCell}>
              <div className={styles.avatar}>
                {(user.first_name?.[0] || "U").toUpperCase()}
              </div>
              <div className={styles.userInfo}>
                <span className={styles.name}>{user.first_name} {user.last_name}</span>
                <span className={styles.email}>{user.email || "—"}</span>
              </div>
            </div>,
            <PhoneCallLink phoneNumber={user.phone_number} mask={isNumberMasking} />,
            <span style={{ fontWeight: 500 }}>{user.roles?.name || "—"}</span>,
            <span style={{ color: "var(--text-muted)" }}>
              {user.created_at ? new Date(user.created_at).toLocaleDateString("en-GB", { month: "short", day: "numeric", year: "numeric" }) : "—"}
            </span>,
            <span className={`${styles.approvalBadge} ${styles[user.approval_status || "pending"]}`}>
              {user.approval_status || "pending"}
            </span>,
          ])}
          emptyMessage="No users found"
          emptyDescription="No users have registered yet."
        />
      </div>
    </div>
  );
}

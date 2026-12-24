"use client";

import React, { useState, useEffect } from "react";
import { fetchAdminHrmsDashboardData } from "@/api/supabaseAdminHrmsDashboard";
import MetricCard from "@/components/metricCard";
import DirhamIcon from "@/icons/dirhamIcon";
import CommonTable from "@/components/commonTable";
import {
    Users,
    CheckCircle,
    Calendar,
    DollarSign,
    Clock,
    TrendingUp,
    Activity,
    Briefcase,
    AlertCircle,
    Check,
    X,
    Filter
} from "lucide-react";
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Legend
} from "recharts";
import { toast } from "sonner";
import { hrmsApi } from "@/api/hrms";

import styles from "./hrms.module.scss";
import dashStyles from "../dashboard/dashboard.module.scss";

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

export default function AdminHrmsDashboard() {
    const now = new Date();
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    const loadData = async (m = month, y = year) => {
        try {
            setLoading(true);
            const res = await fetchAdminHrmsDashboardData(m, y);
            setData(res);
            setError(null);
        } catch (err) {
            console.error("Error loading Admin HRMS Dashboard:", err);
            setError(err.message || "Failed to load dashboard metrics");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleApplyFilters = () => {
        loadData(month, year);
    };

    const handleClearFilters = () => {
        const m = now.getMonth() + 1;
        const y = now.getFullYear();
        setMonth(m);
        setYear(y);
        loadData(m, y);
    };

    const handleApproveLeave = async (id) => {
        try {
            setActionLoading({ id, type: "approve" });
            await hrmsApi.approveLeave(id);
            toast.success("Leave request approved successfully");
            await loadData();
        } catch (err) {
            toast.error(err.message || "Failed to approve leave");
        } finally {
            setActionLoading(null);
        }
    };

    const handleRejectLeave = async (id) => {
        try {
            setActionLoading({ id, type: "reject" });
            await hrmsApi.rejectLeave(id);
            toast.success("Leave request rejected successfully");
            await loadData();
        } catch (err) {
            toast.error(err.message || "Failed to reject leave");
        } finally {
            setActionLoading(null);
        }
    };

    if (loading) {
        return (
            <div className={styles.dashSection}>
                <div className={styles.metricsSkeleton}>
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className={styles.metricSkCard} />
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.dashSection} style={{ textAlign: "center", padding: "40px 0" }}>
                <AlertCircle size={40} color="#ef4444" style={{ marginBottom: 12 }} />
                <h3 style={{ color: "#ef4444" }}>Error Loading HRMS Dashboard</h3>
                <p className={styles.muted}>{error}</p>
                <button className={`${styles.btn} ${styles.primary}`} style={{ marginTop: 12 }} onClick={() => loadData()}>
                    Retry
                </button>
            </div>
        );
    }

    const { stats, todayClockIns, pendingLeaves, dailyTrend } = data;

    const hasDailyTrendData = Array.isArray(dailyTrend) && dailyTrend.length > 0 && dailyTrend.some(d => d["Total Hours"] > 0 || d["Employees Present"] > 0);

    const years = [];
    for (let y = now.getFullYear(); y >= 2023; y--) years.push(y);

    const cards = [
        {
            title: "Total Employees",
            value: stats.totalEmployees,
            sub: "Configured user profiles",
            type: "primary",
            icon: Users,
        },
        {
            title: "Active Today",
            value: stats.activeToday,
            sub: `Out of ${stats.totalEmployees} employees`,
            type: "success",
            icon: CheckCircle,
        },
        {
            title: "Pending Leaves",
            value: stats.pendingLeaves,
            sub: "Awaiting admin approval",
            type: "warning",
            icon: AlertCircle,
        },
        {
            title: "Payroll Estimate",
            value: <><DirhamIcon size={24} />{stats.totalPayroll.toLocaleString()}</>,
            sub: "Total monthly config salary",
            type: "info",
            icon: DollarSign,
        },
        {
            title: "Total Hours Worked",
            value: `${stats.totalHoursWorked}h`,
            sub: `Avg ${stats.avgHoursPerDay}h per present employee`,
            type: "secondary",
            icon: Clock,
        }
    ];

    return (
        <div className={styles.dashSection}>
            {/* Filters */}
            <div className={styles.filterCard}>
                <div className={styles.filterRow}>
                    <div className={styles.filterGroup}>
                        <label>Month</label>
                        <select
                            className={styles.sel}
                            value={month}
                            onChange={(e) => setMonth(+e.target.value)}
                        >
                            {MONTHS.map((m, i) => (
                                <option key={i} value={i + 1}>{m}</option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.filterGroup}>
                        <label>Year</label>
                        <select
                            className={styles.sel}
                            value={year}
                            onChange={(e) => setYear(+e.target.value)}
                        >
                            {years.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                    <div className={styles.filterActions}>
                        <button className={`${styles.btn} ${styles.primary}`} onClick={handleApplyFilters}>
                            <Filter size={13} /> Apply
                        </button>
                        <button className={`${styles.btn} ${styles.ghost}`} onClick={handleClearFilters}>
                            Clear
                        </button>
                    </div>
                </div>
            </div>

            {/* Metrics */}
            <div className={styles.metrics}>
                {cards.map((card, idx) => (
                    <MetricCard
                        key={idx}
                        title={card.title}
                        value={card.value}
                        sub={card.sub}
                        type={card.type}
                        icon={card.icon}
                    />
                ))}
            </div>

            {/* Charts Section */}
            <div className={dashStyles.chartsSection}>
                <div className={dashStyles.chartCard} style={{ gridColumn: "span 2", borderRadius: 0 }}>
                    <div className={dashStyles.chartHeader}>
                        <div className={dashStyles.chartTitleBlock}>
                            <Clock size={24} />
                            <div>
                                <h3>Total Work Hours Trend</h3>
                                <p>Total worked hours and presence count per day in {MONTHS[month - 1]} {year}</p>
                            </div>
                        </div>
                    </div>
                    <div className={dashStyles.chartWrapper} style={{ height: 280 }}>
                        {hasDailyTrendData ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={dailyTrend} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0b56db" stopOpacity={0.25} />
                                            <stop offset="95%" stopColor="#0b56db" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis dataKey="day" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                                    <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} />
                                    <Tooltip
                                        content={({ active, payload, label }) => {
                                            if (active && payload && payload.length) {
                                                return (
                                                    <div className={dashStyles.customTooltip}>
                                                        <p className={dashStyles.tooltipLabel}>Day {label}</p>
                                                        <p className={dashStyles.tooltipValue} style={{ color: "#0b56db" }}>
                                                            Worked: {payload[0].value} hrs
                                                        </p>
                                                        <p className={dashStyles.tooltipValue} style={{ color: "#10b981", fontSize: 11, marginTop: 4 }}>
                                                            Present: {payload[1]?.value || 0} employees
                                                        </p>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Legend />
                                    <Area
                                        type="monotone"
                                        dataKey="Total Hours"
                                        stroke="#0b56db"
                                        strokeWidth={2.5}
                                        fillOpacity={1}
                                        fill="url(#colorHours)"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="Employees Present"
                                        stroke="#10b981"
                                        strokeWidth={1.5}
                                        fill="none"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={dashStyles.emptyChartState}>
                                <Clock size={32} />
                                <span>No work hours trend data available</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Today's Clock Ins */}
            <div className={dashStyles.recentSection} style={{ borderRadius: 0, border: "1px solid rgba(18, 18, 18, 0.08)" }}>
                <div className={dashStyles.sectionHeader}>
                    <div className={dashStyles.sectionTitleBlock}>
                        <Activity size={18} />
                        <h3>Today's Attendance Overview</h3>
                    </div>
                </div>
                <CommonTable
                    columns={["Employee Name", "Email", "Clock In", "Clock Out", "Total Hours", "Status", "Notes"]}
                    rows={todayClockIns.map((row) => [
                        <span style={{ fontWeight: 600 }}>{row.employeeName}</span>,
                        <span className={styles.muted}>{row.employeeEmail}</span>,
                        <span>{row.clock_in ? new Date(row.clock_in).toLocaleTimeString(undefined, { timeStyle: 'short' }) : "—"}</span>,
                        <span>{row.clock_out ? new Date(row.clock_out).toLocaleTimeString(undefined, { timeStyle: 'short' }) : "—"}</span>,
                        <strong>{row.total_hours ?? "—"}</strong>,
                        <span className={`${styles.badge} ${row.status === "PRESENT" ? styles.badgeApproved : styles.badgeRejected}`}>
                            {row.status}
                        </span>,
                        <span className={styles.trunc} title={row.notes}>{row.notes || "—"}</span>
                    ])}
                    emptyMessage="No attendance records today"
                    emptyDescription="Employees have not clocked in today."
                />
            </div>

            {/* Pending Leave Requests */}
            <div className={dashStyles.recentSection} style={{ marginTop: 20, borderRadius: 0, border: "1px solid rgba(18, 18, 18, 0.08)" }}>
                <div className={dashStyles.sectionHeader}>
                    <div className={dashStyles.sectionTitleBlock}>
                        <Briefcase size={18} />
                        <h3>Pending Leave Requests</h3>
                    </div>
                </div>
                <CommonTable
                    columns={["Employee Name", "Leave Date", "Type", "Session", "Reason", "Status", "Actions"]}
                    rows={pendingLeaves.map((row) => [
                        <span style={{ fontWeight: 600 }}>{row.employeeName}</span>,
                        <span>{row.leave_date ? new Date(row.leave_date).toLocaleDateString("en-GB") : "—"}</span>,
                        <span>{row.leave_type === "FULL_DAY" ? "Full Day" : "Half Day"}</span>,
                        <span>{row.half_day_session || "—"}</span>,
                        <span className={styles.trunc} title={row.reason}>{row.reason || "—"}</span>,
                        <span className={`${styles.badge} ${styles.badgePending}`}>{row.status}</span>,
                        <div className={styles.actionBtns}>
                            <button
                                className={`${styles.btn} ${styles.success} ${styles.sm}`}
                                disabled={actionLoading?.id === row.id}
                                onClick={() => handleApproveLeave(row.id)}
                            >
                                {actionLoading?.id === row.id && actionLoading?.type === "approve" ? "..." : <><Check size={11} /> Approve</>}
                            </button>
                            <button
                                className={`${styles.btn} ${styles.danger} ${styles.sm}`}
                                disabled={actionLoading?.id === row.id}
                                onClick={() => handleRejectLeave(row.id)}
                            >
                                {actionLoading?.id === row.id && actionLoading?.type === "reject" ? "..." : <><X size={11} /> Reject</>}
                            </button>
                        </div>
                    ])}
                    emptyMessage="No pending leave requests"
                    emptyDescription="All leave requests are up to date."
                />
            </div>
        </div>
    );
}

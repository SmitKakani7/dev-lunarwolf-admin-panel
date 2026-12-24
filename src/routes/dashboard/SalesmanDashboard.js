"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styles from "./dashboard.module.scss";
import { fetchSalesmanDashboardData } from "@/api/supabaseSalesmanDashboard";
import MetricCard from "@/components/metricCard";
import PhoneCallLink from "@/components/PhoneCallLink";
import {
    Target,
    CheckCircle,
    XCircle,
    Calendar,
    TrendingUp,
    Activity,
    Phone,
    MapPin,
    ChevronRight,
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
    BarChart,
    Bar,
} from "recharts";
import CommonTable from "@/components/commonTable";

export default function SalesmanDashboard({ userId, children }) {
    const router = useRouter();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        async function loadDashboard() {
            try {
                setLoading(true);
                const res = await fetchSalesmanDashboardData(userId);
                setData(res);
            } catch (err) {
                console.error("Salesman dashboard error:", err);
                setError(err.message || "Failed to load dashboard");
            } finally {
                setLoading(false);
            }
        }
        loadDashboard();
    }, [userId]);

    if (loading) {
        return (
            <div className={styles.dashboardPage}>
                {children}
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

    if (error) {
        return (
            <div className={styles.dashboardPage}>
                {children}
                <div style={{ padding: "60px 0", textAlign: "center", color: "#dc2626" }}>
                    <h2 style={{ fontSize: 20, fontWeight: 800 }}>Error Loading Dashboard</h2>
                    <p style={{ marginTop: 8, fontSize: 14, color: "var(--text-muted)" }}>{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            marginTop: 18,
                            background: "linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%)",
                            color: "#fff",
                            border: "none",
                            padding: "10px 24px",
                            borderRadius: "10px",
                            fontWeight: 600,
                            cursor: "pointer",
                        }}
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    const { stats, leadStatusBreakdown, leadsData, attendanceRecords, leaveRecords, attendanceTrend, currentMonth, currentYear } = data;

    const hasLeadStatusBreakdown = Array.isArray(leadStatusBreakdown) && leadStatusBreakdown.length > 0 && leadStatusBreakdown.some(d => d.value > 0);
    const hasAttendanceTrend = Array.isArray(attendanceTrend) && attendanceTrend.length > 0 && attendanceTrend.some(d => d.Present > 0 || d.Absent > 0 || d.Leave > 0);

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthName = monthNames[currentMonth - 1];

    const metricCards = [
        {
            title: "Assigned Leads",
            value: stats.totalAssignedLeads,
            sub: "Active leads to work on",
            type: "primary",
            icon: Target,
        },
        {
            title: "Present Days",
            value: stats.presentDays,
            sub: `${monthName} ${currentYear}`,
            type: "success",
            icon: CheckCircle,
        },
        {
            title: "Absent Days",
            value: stats.absentDays,
            sub: `${monthName} ${currentYear}`,
            type: "danger",
            icon: XCircle,
        },
        {
            title: "Leave Balance",
            value: stats.pendingLeaves + stats.approvedLeaves,
            sub: `${stats.approvedLeaves} approved, ${stats.pendingLeaves} pending`,
            type: "warning",
            icon: Calendar,
        },
    ];

    const CustomAreaTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className={styles.customTooltip}>
                    <p className={styles.tooltipLabel}>Day {label}</p>
                    {payload.map((entry, idx) => (
                        <p key={idx} className={styles.tooltipValue} style={{ color: entry.color }}>
                            {entry.name}: {entry.value}
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    const CustomPieTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className={styles.customTooltip}>
                    <p className={styles.tooltipLabel}>{payload[0].name}</p>
                    <p className={styles.tooltipValue}>{payload[0].value} leads</p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className={styles.dashboardPage}>
            {children}
            {/* Metrics Grid */}
            <div className={styles.metricsGrid}>
                {metricCards.map((card, idx) => (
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

            {/* Charts Grid */}
            <div className={styles.chartsSection}>
                {/* Lead Status Distribution */}
                <div className={styles.chartCard}>
                    <div className={styles.chartHeader}>
                        <div className={styles.chartTitleBlock}>
                            <Target size={24} />
                            <div>
                                <h3>Lead Status Distribution</h3>
                                <p>Breakdown of assigned leads by status</p>
                            </div>
                        </div>
                    </div>
                    <div className={styles.chartWrapper} style={{ height: 250 }}>
                        {hasLeadStatusBreakdown ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={leadStatusBreakdown}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={50}
                                        outerRadius={75}
                                        paddingAngle={3}
                                        dataKey="value"
                                        stroke="#000000"
                                        strokeWidth={2.5}
                                    >
                                        {leadStatusBreakdown.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} stroke="#000000" strokeWidth={2.5} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<CustomPieTooltip />} />
                                    <Legend verticalAlign="bottom" height={30} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.emptyChartState}>
                                <Target size={32} />
                                <span>No lead status distribution data available</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Attendance Trend */}
                <div className={styles.chartCard}>
                    <div className={styles.chartHeader}>
                        <div className={styles.chartTitleBlock}>
                            <Activity size={24} />
                            <div>
                                <h3>Attendance Trend</h3>
                                <p>{monthName} {currentYear} overview</p>
                            </div>
                        </div>
                    </div>
                    <div className={styles.chartWrapper}>
                        {hasAttendanceTrend ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={attendanceTrend} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                                    <YAxis stroke="#64748b" fontSize={11} />
                                    <Tooltip />
                                    <Legend />
                                    <Bar dataKey="Present" stackId="a" fill="#10B981" />
                                    <Bar dataKey="Absent" stackId="a" fill="#EF4444" />
                                    <Bar dataKey="Leave" stackId="a" fill="#F59E0B" />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.emptyChartState}>
                                <Activity size={32} />
                                <span>No attendance trend data available</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Assigned Leads Table */}
            <div className={styles.recentSection}>
                <div className={styles.sectionHeader}>
                    <div className={styles.sectionTitleBlock}>
                        <Target size={18} />
                        <h3>Recent Assigned Leads</h3>
                    </div>
                    <button className={styles.viewAllBtn} onClick={() => router.push("/crm?tab=leads")}>
                        <span>View All Leads</span> <ChevronRight size={14} />
                    </button>
                </div>
                <CommonTable
                    columns={["Lead Name", "Phone", "Source", "Project", "Status", "Created"]}
                    rows={(leadsData || []).slice(0, 5).map((lead) => [
                        <span style={{ fontWeight: 500 }}>{lead.name || "—"}</span>,
                        <PhoneCallLink phoneNumber={lead.phone_number} mask={true} />,
                        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{lead.source || "—"}</span>,
                        <span style={{ fontSize: 12 }}>{lead.project || "—"}</span>,
                        <span
                            style={{
                                padding: "4px 8px",
                                borderRadius: "4px",
                                fontSize: 11,
                                fontWeight: 600,
                                backgroundColor:
                                    lead.status === "WON" ? "#DCFCE7" :
                                        lead.status === "IN_CLOSING" ? "#FEF3C7" :
                                            lead.status === "CONTACTED" ? "#E0E7FF" :
                                                lead.status === "LOST" ? "#FEE2E2" :
                                                    "#F3F4F6",
                                color:
                                    lead.status === "WON" ? "#166534" :
                                        lead.status === "IN_CLOSING" ? "#92400E" :
                                            lead.status === "CONTACTED" ? "#3730A3" :
                                                lead.status === "LOST" ? "#991B1B" :
                                                    "#374151",
                            }}
                        >
                            {lead.status || "NEW"}
                        </span>,
                        <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
                            {lead.created_at ? new Date(lead.created_at).toLocaleDateString("en-GB", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                        </span>,
                    ])}
                    emptyMessage="No leads assigned"
                    emptyDescription="You don't have any leads assigned yet."
                />
            </div>

        </div>
    );
}

"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import { hrmsApi } from "@/api/hrms";
import MetricCard from "@/components/metricCard";
import CommonTable from "@/components/commonTable";
import {
    CheckCircle,
    XCircle,
    AlertCircle,
    Clock,
    Briefcase,
    Filter,
    Activity,
    Calendar,
} from "lucide-react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
} from "recharts";

import styles from "./dashboard.module.scss";
import hrmsStyles from "../hrms/hrms.module.scss";

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

export default function EmployeeHrmsDashboard({ userId, children }) {
    const now = new Date();
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [summary, setSummary] = useState(null);
    const [attendanceList, setAttendanceList] = useState([]);
    const [leavesList, setLeavesList] = useState([]);

    const loadData = async (m = month, y = year) => {
        try {
            setLoading(true);
            const monthPad = String(m).padStart(2, "0");
            const lastDay = new Date(y, m, 0).getDate();
            const monthStart = `${y}-${monthPad}-01`;
            const monthEnd = `${y}-${monthPad}-${String(lastDay).padStart(2, "0")}`;

            // Fetch summary stats from API; fetch logs and calendar config from Supabase directly
            const [summaryRes, attRes, leavesRes, defaultOffDaysRes, monthlyCalendarRes] = await Promise.all([
                hrmsApi.getSummary(m, y),
                supabase
                    .from("hrms_attendance")
                    .select("*")
                    .eq("user_id", userId)
                    .gte("date", monthStart)
                    .lte("date", monthEnd)
                    .order("date", { ascending: false }),
                supabase
                    .from("hrms_leaves")
                    .select("*")
                    .eq("user_id", userId)
                    .gte("leave_date", monthStart)
                    .lte("leave_date", monthEnd)
                    .order("leave_date", { ascending: false }),
                supabase
                    .from("hrms_default_off_days")
                    .select("default_off_days")
                    .order("updated_at", { ascending: false })
                    .limit(1)
                    .maybeSingle(),
                supabase
                    .from("hrms_monthly_calendar")
                    .select("*")
                    .eq("year", y)
                    .eq("month", m)
                    .maybeSingle()
            ]);

            if (attRes.error) throw attRes.error;
            if (leavesRes.error) throw leavesRes.error;

            const attData = attRes.data || [];
            const leavesData = leavesRes.data || [];
            const defaultOffDays = defaultOffDaysRes?.data?.default_off_days || [];
            const customOffDays = monthlyCalendarRes?.data?.off_days || [];
            const customWorkingDays = monthlyCalendarRes?.data?.working_days || [];

            // Combine attendance records with calendar configuration to build a complete list of logs
            const attendanceMap = new Map(attData.map(r => [r.date, r]));
            const leavesMap = new Map(leavesData.filter(r => r.status === "APPROVED").map(r => [r.leave_date, r]));

            const logs = [];
            // Generate all dates in the selected month
            for (let d = 1; d <= lastDay; d++) {
                const dateStr = `${y}-${monthPad}-${String(d).padStart(2, "0")}`;
                const dateObj = new Date(y, m - 1, d);
                const dayName = dateObj.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();

                const record = attendanceMap.get(dateStr);
                const leave = leavesMap.get(dateStr);

                if (record) {
                    logs.push({
                        id: record.id,
                        date: dateStr,
                        day: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
                        clock_in: record.clock_in,
                        clock_out: record.clock_out,
                        total_hours: record.total_hours,
                        status: record.status,
                        notes: record.notes
                    });
                } else if (leave) {
                    logs.push({
                        id: `leave-${dateStr}`,
                        date: dateStr,
                        day: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
                        clock_in: null,
                        clock_out: null,
                        total_hours: "—",
                        status: "LEAVE",
                        notes: `Leave Approved: ${leave.reason || "—"}`
                    });
                } else {
                    // Check if it is a working day or off day
                    const isCustomWorking = customWorkingDays.includes(d);
                    const isCustomOff = customOffDays.includes(d);
                    const isDefaultOff = defaultOffDays.includes(dayName);

                    const isOffDay = isCustomOff || (isDefaultOff && !isCustomWorking);

                    logs.push({
                        id: `empty-${dateStr}`,
                        date: dateStr,
                        day: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
                        clock_in: null,
                        clock_out: null,
                        total_hours: "—",
                        status: isOffDay ? "WEEKEND" : "ABSENT",
                        notes: isOffDay ? "Scheduled Off Day" : "No clock-in recorded"
                    });
                }
            }

            setSummary(summaryRes?.data || summaryRes || null);
            setAttendanceList(logs);
            setLeavesList(leavesData);
            setError(null);
        } catch (err) {
            console.error("Error loading employee HRMS dashboard from Supabase:", err);
            setError(err.message || "Failed to load dashboard metrics");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [userId]);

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

    if (loading) {
        return (
            <div className={styles.dashboardPage}>
                {children}
                <div className={hrmsStyles.metricsSkeleton}>
                    {[...Array(6)].map((_, i) => (
                        <div key={i} className={hrmsStyles.metricSkCard} />
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={styles.dashboardPage}>
                {children}
                <div style={{ textAlign: "center", padding: "40px 0" }}>
                    <AlertCircle size={40} color="#ef4444" style={{ marginBottom: 12 }} />
                    <h3 style={{ color: "#ef4444" }}>Error Loading Dashboard</h3>
                    <p style={{ color: "var(--text-muted)", marginTop: 8 }}>{error}</p>
                    <button className={`${hrmsStyles.btn} ${hrmsStyles.primary}`} style={{ marginTop: 12, display: "inline-flex" }} onClick={() => loadData()}>
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    // Process daily trend data
    const trendData = [...attendanceList]
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .map(r => ({
            day: new Date(r.date).getDate(),
            "Hours Worked": Number(r.total_hours || 0),
        }));

    const hasTrendData = Array.isArray(trendData) && trendData.length > 0 && trendData.some(d => d["Hours Worked"] > 0);

    // Process status breakdown pie chart data
    const statusCounts = attendanceList.reduce((acc, r) => {
        const status = r.status || "PRESENT";
        acc[status] = (acc[status] || 0) + 1;
        return acc;
    }, {});

    const pieData = Object.keys(statusCounts).map(status => {
        let label = status;
        let color = "#64748b"; // fallback
        if (status === "PRESENT") { color = "#10b981"; label = "Present"; }
        else if (status === "ABSENT") { color = "#ef4444"; label = "Absent"; }
        else if (status === "HALF_DAY") { color = "#f59e0b"; label = "Half Day"; }
        return { name: label, value: statusCounts[status], color };
    });

    const hasPieData = pieData.length > 0 && pieData.some(d => d.value > 0);

    const years = [];
    for (let y = now.getFullYear(); y >= 2023; y--) years.push(y);

    const cards = [
        {
            title: "Total Working Days",
            value: summary?.total_working_days ?? 0,
            sub: `${MONTHS[month - 1]} ${year}`,
            type: "primary",
            icon: Calendar,
        },
        {
            title: "Days Present",
            value: summary?.days_present ?? 0,
            sub: `${MONTHS[month - 1]} ${year}`,
            type: "success",
            icon: CheckCircle,
        },

        {
            title: "Half Days",
            value: summary?.half_days ?? 0,
            sub: `${MONTHS[month - 1]} ${year}`,
            type: "info",
            icon: AlertCircle,
        },
        {
            title: "Total Hours",
            value: `${summary?.total_hours ?? 0}h`,
            sub: "Total hours worked",
            type: "primary",
            icon: Clock,
        },
        {
            title: "Leaves Taken",
            value: summary?.leaves_taken ?? 0,
            sub: `${MONTHS[month - 1]} ${year}`,
            type: "secondary",
            icon: Briefcase,
        }
    ];

    const getBadgeClass = (status) => {
        if (status === "APPROVED" || status === "PRESENT") return hrmsStyles.badgeApproved;
        if (status === "REJECTED" || status === "ABSENT") return hrmsStyles.badgeRejected;
        return hrmsStyles.badgePending;
    };

    return (
        <div className={styles.dashboardPage}>
            {children}
            {/* Filters */}
            <div className={hrmsStyles.filterCard}>
                <div className={hrmsStyles.filterRow}>
                    <div className={hrmsStyles.filterGroup}>
                        <label>Month</label>
                        <select
                            className={hrmsStyles.sel}
                            value={month}
                            onChange={(e) => setMonth(+e.target.value)}
                        >
                            {MONTHS.map((m, i) => (
                                <option key={i} value={i + 1}>{m}</option>
                            ))}
                        </select>
                    </div>
                    <div className={hrmsStyles.filterGroup}>
                        <label>Year</label>
                        <select
                            className={hrmsStyles.sel}
                            value={year}
                            onChange={(e) => setYear(+e.target.value)}
                        >
                            {years.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                    <div className={hrmsStyles.filterActions}>
                        <button className={`${hrmsStyles.btn} ${hrmsStyles.primary}`} onClick={handleApplyFilters}>
                            <Filter size={13} /> Apply
                        </button>
                        <button className={`${hrmsStyles.btn} ${hrmsStyles.ghost}`} onClick={handleClearFilters}>
                            Clear
                        </button>
                    </div>
                </div>
            </div>

            {/* Metrics */}
            <div className={styles.metricsGrid}>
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
            <div className={styles.chartsSection}>
                {/* Daily Work Hours Trend */}
                <div className={styles.chartCard}>
                    <div className={styles.chartHeader}>
                        <div className={styles.chartTitleBlock}>
                            <Clock size={24} />
                            <div>
                                <h3>Daily Work Hours Trend</h3>
                                <p>Worked hours per day in {MONTHS[month - 1]} {year}</p>
                            </div>
                        </div>
                    </div>
                    <div className={styles.chartWrapper} style={{ height: 260 }}>
                        {hasTrendData ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trendData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorHoursEmployee" x1="0" y1="0" x2="0" y2="1">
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
                                                    <div className={styles.customTooltip}>
                                                        <p className={styles.tooltipLabel}>Day {label}</p>
                                                        <p className={styles.tooltipValue} style={{ color: "#0b56db" }}>
                                                            Worked: {payload[0].value} hrs
                                                        </p>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="Hours Worked"
                                        stroke="#0b56db"
                                        strokeWidth={2.5}
                                        fillOpacity={1}
                                        fill="url(#colorHoursEmployee)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.emptyChartState}>
                                <Clock size={32} />
                                <span>No daily work hours trend data available</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Status Breakdown */}
                <div className={styles.chartCard}>
                    <div className={styles.chartHeader}>
                        <div className={styles.chartTitleBlock}>
                            <Activity size={24} />
                            <div>
                                <h3>Attendance Status Breakdown</h3>
                                <p>Status counts for {MONTHS[month - 1]} {year}</p>
                            </div>
                        </div>
                    </div>
                    <div className={styles.chartWrapper} style={{ height: 260 }}>
                        {hasPieData ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={50}
                                        outerRadius={75}
                                        paddingAngle={3}
                                        dataKey="value"
                                        stroke="#000000"
                                        strokeWidth={2.5}
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} stroke="#000000" strokeWidth={2.5} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        content={({ active, payload }) => {
                                            if (active && payload && payload.length) {
                                                return (
                                                    <div className={styles.customTooltip}>
                                                        <p className={styles.tooltipLabel}>{payload[0].name}</p>
                                                        <p className={styles.tooltipValue}>{payload[0].value} days</p>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Legend verticalAlign="bottom" height={36} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className={styles.emptyChartState}>
                                <Activity size={32} />
                                <span>No attendance status data available</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Attendance Logs */}
            <div className={styles.recentSection} style={{ marginTop: 20, borderRadius: 0, border: "1px solid rgba(18, 18, 18, 0.08)" }}>
                <div className={styles.sectionHeader}>
                    <div className={styles.sectionTitleBlock}>
                        <Activity size={18} />
                        <h3>Recent Attendance Logs</h3>
                    </div>
                </div>
                <CommonTable
                    columns={["Sr.", "Date", "Clock In", "Clock Out", "Total Hours", "Status", "Notes"]}
                    rows={[...attendanceList]
                        .sort((a, b) => new Date(b.date) - new Date(a.date))
                        .slice(0, 3)
                        .map((row, idx) => [
                            idx + 1,
                            row.date ? new Date(row.date).toLocaleDateString("en-GB") : "—",
                            row.clock_in ? new Date(row.clock_in).toLocaleTimeString(undefined, { timeStyle: 'short' }) : "—",
                            row.clock_out ? new Date(row.clock_out).toLocaleTimeString(undefined, { timeStyle: 'short' }) : "—",
                            <strong>{row.total_hours ?? "—"}</strong>,
                            <span key={`badge-att-${row.id}`} className={`${hrmsStyles.badge} ${getBadgeClass(row.status)}`}>
                                {row.status}
                            </span>,
                            <span key={`note-att-${row.id}`} className={hrmsStyles.trunc} title={row.notes}>{row.notes || "—"}</span>
                        ])}
                    emptyMessage="No attendance logs found"
                    emptyDescription="You have no attendance records for this period."
                />
            </div>

            {/* Leaves Requests */}
            <div className={styles.recentSection} style={{ marginTop: 20, borderRadius: 0, border: "1px solid rgba(18, 18, 18, 0.08)" }}>
                <div className={styles.sectionHeader}>
                    <div className={styles.sectionTitleBlock}>
                        <Briefcase size={18} />
                        <h3>My Leave Requests</h3>
                    </div>
                </div>
                <CommonTable
                    columns={["Sr.", "Leave Date", "Leave Type", "Session", "Reason", "Status", "Admin Note"]}
                    rows={[...leavesList]
                        .sort((a, b) => new Date(b.leave_date) - new Date(a.leave_date))
                        .slice(0, 3)
                        .map((row, idx) => [
                            idx + 1,
                            row.leave_date ? new Date(row.leave_date).toLocaleDateString("en-GB") : "—",
                            row.leave_type === "FULL_DAY" ? "Full Day" : "Half Day",
                            row.half_day_session || "—",
                            <span key={`reason-l-${row.id}`} className={hrmsStyles.trunc} title={row.reason}>{row.reason || "—"}</span>,
                            <span key={`badge-l-${row.id}`} className={`${hrmsStyles.badge} ${getBadgeClass(row.status)}`}>
                                {row.status}
                            </span>,
                            <span key={`anote-l-${row.id}`} className={hrmsStyles.trunc} title={row.admin_note}>{row.admin_note || "—"}</span>
                        ])}
                    emptyMessage="No leave requests found"
                    emptyDescription="All leave requests are up to date."
                />
            </div>
        </div>
    );
}

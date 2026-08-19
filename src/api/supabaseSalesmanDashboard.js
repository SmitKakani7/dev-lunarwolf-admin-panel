import { supabase } from "@/lib/supabaseClient";

/**
 * Fetches salesman dashboard data: assigned leads, attendance, and leaves
 */
export async function fetchSalesmanDashboardData(userId) {
    if (!userId) throw new Error("User ID is required");

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const monthPad = String(currentMonth).padStart(2, "0");
    // Compute real last day of the month (handles 28/29/30/31 correctly)
    const lastDay = new Date(currentYear, currentMonth, 0).getDate();
    const monthStart = `${currentYear}-${monthPad}-01`;
    const monthEnd = `${currentYear}-${monthPad}-${String(lastDay).padStart(2, "0")}`;

    // 1. Fetch leads assigned to this salesman directly from crm_leads
    const { data: leadsData, error: err1 } = await supabase
        .from("crm_leads")
        .select("id, name, email, phone_number, source, project, status, created_at, updated_at, description")
        .eq("assigned_to", userId)
        .order("created_at", { ascending: false });
    if (err1) throw err1;

    // Count leads by status
    const leadStatusMap = {};
    (leadsData || []).forEach((lead) => {
        const status = (lead.status || "NEW").toUpperCase();
        leadStatusMap[status] = (leadStatusMap[status] || 0) + 1;
    });

    // 2. Fetch attendance records for current month
    const { data: attendanceRecords, error: err2 } = await supabase
        .from("hrms_attendance")
        .select("*")
        .eq("user_id", userId)
        .gte("date", monthStart)
        .lte("date", monthEnd)
        .order("date", { ascending: false });
    if (err2) throw err2;

    // Count attendance by status
    const attendanceStatusMap = {};
    (attendanceRecords || []).forEach((record) => {
        const status = record.status || "PRESENT";
        attendanceStatusMap[status] = (attendanceStatusMap[status] || 0) + 1;
    });

    // 3. Fetch leaves for current month
    const { data: leaveRecords, error: err3 } = await supabase
        .from("hrms_leaves")
        .select("*")
        .eq("user_id", userId)
        .gte("leave_date", monthStart)
        .lte("leave_date", monthEnd)
        .order("leave_date", { ascending: false });
    if (err3) throw err3;

    // Count leaves by status
    const leaveStatusMap = {};
    (leaveRecords || []).forEach((leave) => {
        const status = leave.status || "PENDING";
        leaveStatusMap[status] = (leaveStatusMap[status] || 0) + 1;
    });

    // 4. Lead status breakdown for pie chart — match actual crm_leads status values
    const STATUS_COLORS = {
        NEW: "#3B82F6",
        CONTACTED: "#8B5CF6",
        MEETING_SCHEDULED: "#EC4899",
        DEMO_DONE: "#F59E0B",
        IN_CLOSING: "#6366F1",
        REVISIT_LATER: "#64748B",
        WON: "#10B981",
        LOST: "#EF4444",
    };

    const leadConversionData = Object.entries(leadStatusMap)
        .map(([status, count]) => ({
            name: status.replace(/_/g, " "),
            value: count,
            color: STATUS_COLORS[status] || "#CBD5E1",
        }))
        .filter((item) => item.value > 0);

    if (leadConversionData.length === 0) {
        leadConversionData.push({ name: "No Leads", value: 1, color: "#CBD5E1" });
    }

    // 5. Generate attendance trend for current month (only up to today)
    const today = now.getDate();
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const daysToShow = Math.min(today, daysInMonth);
    const attendanceTrend = [];

    for (let day = 1; day <= daysToShow; day++) {
        const dateStr = `${currentYear}-${monthPad}-${String(day).padStart(2, "0")}`;
        const record = (attendanceRecords || []).find((r) => r.date === dateStr);
        attendanceTrend.push({
            date: day,
            Present: record?.status === "PRESENT" ? 1 : 0,
            Absent: record?.status === "ABSENT" ? 1 : 0,
            Leave: record?.status === "LEAVE" ? 1 : 0,
        });
    }

    return {
        stats: {
            totalAssignedLeads: (leadsData || []).length,
            presentDays: attendanceStatusMap.PRESENT || 0,
            absentDays: attendanceStatusMap.ABSENT || 0,
            leaveDays: attendanceStatusMap.LEAVE || 0,
            pendingLeaves: leaveStatusMap.PENDING || 0,
            approvedLeaves: leaveStatusMap.APPROVED || 0,
            rejectedLeaves: leaveStatusMap.REJECTED || 0,
        },
        leadsData: leadsData || [],
        leadStatusBreakdown: leadConversionData,
        attendanceRecords: attendanceRecords || [],
        leaveRecords: leaveRecords || [],
        attendanceTrend,
        currentMonth,
        currentYear,
    };
}

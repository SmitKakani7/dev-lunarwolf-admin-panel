import { supabase } from "@/lib/supabaseClient";

/**
 * Fetches aggregate admin dashboard data for HRMS
 */
export async function fetchAdminHrmsDashboardData(month, year) {
    const now = new Date();
    const currentYear = year || now.getFullYear();
    const currentMonth = month || (now.getMonth() + 1);

    const monthPad = String(currentMonth).padStart(2, "0");
    const lastDay = new Date(currentYear, currentMonth, 0).getDate();
    const monthStart = `${currentYear}-${monthPad}-01`;
    const monthEnd = `${currentYear}-${monthPad}-${String(lastDay).padStart(2, "0")}`;

    // Get today's date in local YYYY-MM-DD format
    const todayDateStr = now.toLocaleDateString("en-CA"); // YYYY-MM-DD

    // Execute queries in parallel
    const [
        configsRes,
        usersRes,
        todayAttendanceRes,
        pendingLeavesRes,
        monthlyAttendanceRes,
        monthlyLeavesRes
    ] = await Promise.all([
        supabase.from("hrms_employee_config").select("*"),
        supabase.from("users").select(`
            id, first_name, last_name, email, role_id,
            roles!users_role_id_fkey(id, name)
        `),
        supabase.from("hrms_attendance").select(`
            id, user_id, clock_in, clock_out, status, notes, total_hours
        `).eq("date", todayDateStr),
        supabase.from("hrms_leaves").select(`
            id, user_id, leave_date, leave_type, reason, status, half_day_session, created_at
        `).eq("status", "PENDING").order("created_at", { ascending: false }),
        supabase.from("hrms_attendance").select("id, user_id, date, status, total_hours")
            .gte("date", monthStart).lte("date", monthEnd),
        supabase.from("hrms_leaves").select("id, user_id, leave_date, status, leave_type")
            .gte("leave_date", monthStart).lte("leave_date", monthEnd)
    ]);

    if (configsRes.error) throw configsRes.error;
    if (usersRes.error) throw usersRes.error;
    if (todayAttendanceRes.error) throw todayAttendanceRes.error;
    if (pendingLeavesRes.error) throw pendingLeavesRes.error;
    if (monthlyAttendanceRes.error) throw monthlyAttendanceRes.error;
    if (monthlyLeavesRes.error) throw monthlyLeavesRes.error;

    const usersList = usersRes.data || [];
    const configs = configsRes.data || [];
    const todayAttendance = todayAttendanceRes.data || [];
    const pendingLeaves = pendingLeavesRes.data || [];
    const monthlyAttendance = monthlyAttendanceRes.data || [];
    const monthlyLeaves = monthlyLeavesRes.data || [];

    // Map users to quick lookup by ID
    const usersMap = {};
    usersList.forEach(u => {
        usersMap[u.id] = {
            id: u.id,
            name: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "Employee",
            email: u.email,
            role: u.roles?.name || "Sales"
        };
    });

    // Count all employees (excluding Admin, Sub Admin, and User roles)
    const employees = usersList.filter((u) => {
        const roleName = (u.roles?.name || "").toLowerCase().trim();
        return !["admin", "sub admin", "user"].includes(roleName);
    });
    const totalEmployees = employees.length;
    const employeeIds = new Set(employees.map(e => e.id));

    // Calculate total monthly payroll for employees only
    const totalPayroll = configs
        .filter(c => employeeIds.has(c.user_id))
        .reduce((sum, c) => sum + Number(c.monthly_salary || 0), 0);

    // Today stats for employees only
    const activeTodayCount = todayAttendance.filter(r => employeeIds.has(r.user_id) && (r.status === "PRESENT" || r.clock_in)).length;

    // Monthly stats for employees only
    const totalHoursWorked = monthlyAttendance.filter(r => employeeIds.has(r.user_id)).reduce((sum, r) => sum + Number(r.total_hours || 0), 0);
    const totalPresentDays = monthlyAttendance.filter(r => employeeIds.has(r.user_id) && r.status === "PRESENT").length;
    const averageDailyWorkHours = totalPresentDays > 0 ? (totalHoursWorked / totalPresentDays) : 0;

    const approvedLeavesCount = monthlyLeaves.filter(l => employeeIds.has(l.user_id) && l.status === "APPROVED").length;
    const pendingLeavesCount = pendingLeaves.filter(l => employeeIds.has(l.user_id)).length;

    // Attendance breakdown for today (employees only)
    const todayClockIns = todayAttendance
        .filter(att => employeeIds.has(att.user_id))
        .map(att => ({
            ...att,
            employeeName: usersMap[att.user_id]?.name || "Unknown",
            employeeEmail: usersMap[att.user_id]?.email || ""
        }));

    // Pending leaves mapped with user info (employees only)
    const mappedPendingLeaves = pendingLeaves
        .filter(leave => employeeIds.has(leave.user_id))
        .map(leave => ({
            ...leave,
            employeeName: usersMap[leave.user_id]?.name || "Unknown",
            employeeEmail: usersMap[leave.user_id]?.email || ""
        }));

    // Generate work hours trend chart data: daily worked hours sum for the month
    const dailyTrend = [];
    const daysToShow = currentMonth === (now.getMonth() + 1) && currentYear === now.getFullYear()
        ? now.getDate()
        : lastDay;

    for (let d = 1; d <= daysToShow; d++) {
        const dateStr = `${currentYear}-${monthPad}-${String(d).padStart(2, "0")}`;
        const dayAttendance = monthlyAttendance.filter(r => employeeIds.has(r.user_id) && r.date === dateStr);
        const hours = dayAttendance.reduce((sum, r) => sum + Number(r.total_hours || 0), 0);
        const presentCount = dayAttendance.filter(r => r.status === "PRESENT").length;

        dailyTrend.push({
            day: d,
            "Total Hours": Number(hours.toFixed(1)),
            "Employees Present": presentCount
        });
    }

    return {
        stats: {
            totalEmployees,
            activeToday: activeTodayCount,
            pendingLeaves: pendingLeavesCount,
            totalPayroll,
            totalHoursWorked: Number(totalHoursWorked.toFixed(1)),
            avgHoursPerDay: Number(averageDailyWorkHours.toFixed(1)),
            approvedLeaves: approvedLeavesCount
        },
        todayClockIns,
        pendingLeaves: mappedPendingLeaves,
        dailyTrend,
        currentMonth,
        currentYear
    };
}

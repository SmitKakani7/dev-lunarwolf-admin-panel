import { fetchWithAuth } from "@/lib/fetchWithAuth";

const BASE = `${process.env.NEXT_PUBLIC_BACKEND_URL}/hrms`

async function req(method, path, body) {
    const res = await fetchWithAuth(`${BASE}${path}`, {
        method,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.detail || err?.message || `Request failed: ${res.status}`);
    }
    return res.json();
}

// ── Attendance ──────────────────────────────────────────────────────────────
export const hrmsApi = {
    clockIn: (notes) => req("POST", "/attendance/clock-in", { notes: notes || null }),
    clockOut: (notes) => req("POST", "/attendance/clock-out", { notes: notes || null }),
    getToday: () => req("GET", "/attendance/today"),
    getMyAttendance: (month, year) => {
        const q = new URLSearchParams();
        if (month) q.set("month", month);
        if (year) q.set("year", year);
        const qs = q.toString();
        return req("GET", `/attendance/my${qs ? `?${qs}` : ""}`);
    },
    getSummary: (month, year) => {
        const q = new URLSearchParams();
        q.set("month", month || (new Date().getMonth() + 1));
        q.set("year", year || new Date().getFullYear());
        return req("GET", `/attendance/summary?${q.toString()}`);
    },
    getUserAttendance: (userId, month, year) => {
        const q = new URLSearchParams();
        if (month) q.set("month", month);
        if (year) q.set("year", year);
        if (userId && userId !== "all") q.set("user_id", userId);
        const qs = q.toString();
        return req("GET", `/attendance${qs ? `?${qs}` : ""}`);
    },

    // ── Leaves ────────────────────────────────────────────────────────────────
    applyLeave: (data) => req("POST", "/leaves", { ...data, half_day_session: data.half_day_session ?? "" }),
    getLeaves: (params) => {
        const q = new URLSearchParams();
        if (params.month) q.set("month", params.month);
        if (params.year) q.set("year", params.year);
        if (params.status) q.set("status", params.status);
        if (params.user_id) q.set("user_id", params.user_id);
        return req("GET", `/leaves?${q}`);
    },
    getMyLeaves: (params) => {
        const q = new URLSearchParams();
        if (params.month) q.set("month", params.month);
        if (params.year) q.set("year", params.year);
        if (params.status) q.set("status", params.status);
        return req("GET", `/leaves/my?${q}`);
    },
    approveLeave: (id, note) => req("PATCH", `/leaves/${id}/approve`, { note: note || null }),
    rejectLeave: (id, note) => req("PATCH", `/leaves/${id}/reject`, { note: note || null }),

    // ── Salary ────────────────────────────────────────────────────────────────
    calculateSalary: (data) => req("POST", "/salary/calculate", data),
    getMySalary: (month, year) => {
        const q = new URLSearchParams();
        if (month) q.set("month", month);
        if (year) q.set("year", year);
        const qs = q.toString();
        return req("GET", `/salary/my${qs ? `?${qs}` : ""}`);
    },
    getUserSalary: (userId, month, year) => {
        const q = new URLSearchParams();
        if (month) q.set("month", month);
        if (year) q.set("year", year);
        if (userId && userId !== "all") q.set("user_id", userId);
        const qs = q.toString();
        return req("GET", `/salary${qs ? `?${qs}` : ""}`);
    },

    setEmployeeConfig: (data) => req("POST", "/config/employee", data),
    getEmployeeConfig: (userId) => {
        const q = new URLSearchParams();
        if (userId && userId !== "all") q.set("user_id", userId);
        const qs = q.toString();
        return req("GET", `/config/employee${qs ? `?${qs}` : ""}`);
    },

    // ── Calendars & Off Days ──────────────────────────────────────────────────
    getDefaultOffDays: () => req("GET", "/config/default-off-days"),
    setDefaultOffDays: (days) => req("POST", "/config/default-off-days", { default_off_days: days }),
    deleteDefaultOffDay: (day) => {
        const q = new URLSearchParams();
        if (day) q.set("day", day);
        return req("DELETE", `/config/default-off-days?${q.toString()}`);
    },
    getMonthlyCalendar: (month, year) => {
        const q = new URLSearchParams();
        q.set("month", month);
        q.set("year", year);
        return req("GET", `/config/calendar?${q.toString()}`);
    },
    setMonthlyCalendar: (data) => req("POST", "/config/calendar", data),
    getResolvedCalendar: (month, year) => {
        const q = new URLSearchParams();
        q.set("month", month);
        q.set("year", year);
        return req("GET", `/config/calendar/resolved?${q.toString()}`);
    },
};

"use client";
import { useState, useCallback } from "react";
import { hrmsApi } from "@/api/hrms";
import { toast } from "sonner";
import { supabase } from "@/lib/supabaseClient";

export function useHrms() {
    const now = new Date();
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(now.getFullYear());

    // Attendance
    const [today, setToday] = useState(null);
    const [todayLoading, setTodayLoading] = useState(false);
    const [summary, setSummary] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [attendanceList, setAttendanceList] = useState([]);
    const [attendanceLoading, setAttendanceLoading] = useState(false);
    const [clockLoading, setClockLoading] = useState(false);

    // Leaves
    const [leaves, setLeaves] = useState([]);
    const [leavesLoading, setLeavesLoading] = useState(false);
    const [leaveActionLoading, setLeaveActionLoading] = useState(false);

    // Salary
    const [salaryRecord, setSalaryRecord] = useState(null);
    const [salaryLoading, setSalaryLoading] = useState(false);
    const [calcLoading, setCalcLoading] = useState(false);

    // Config
    const [empConfig, setEmpConfig] = useState(null);
    const [configLoading, setConfigLoading] = useState(false);

    // Calendars & Off Days
    const [defaultOffDays, setDefaultOffDaysState] = useState([]);
    const [monthlyCalendar, setMonthlyCalendarState] = useState(null);
    const [resolvedCalendar, setResolvedCalendarState] = useState(null);
    const [calLoading, setCalLoadingState] = useState(false);

    const fetchToday = useCallback(async () => {
        setTodayLoading(true);
        try {
            const res = await hrmsApi.getToday();
            setToday(res?.data !== undefined ? res.data : res);
        }
        catch { setToday(null); }
        finally { setTodayLoading(false); }
    }, []);

    const fetchSummary = useCallback(async (m = month, y = year) => {
        setSummaryLoading(true);
        try {
            const [res, defaultOffDaysRes, monthlyCalendarRes] = await Promise.all([
                hrmsApi.getSummary(m, y),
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

            const summaryData = res?.data || res || {};
            const defaultOffDays = defaultOffDaysRes?.data?.default_off_days || [];
            const monthlyCalendar = monthlyCalendarRes?.data || null;

            const totalDaysInMonth = new Date(y, m, 0).getDate();
            const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
            let offDays = defaultOffDays;
            if (monthlyCalendar?.default_off_days && monthlyCalendar.default_off_days.length > 0) {
                offDays = monthlyCalendar.default_off_days;
            }
            const customOnDates = monthlyCalendar?.custom_on_dates || [];
            const customOffDates = monthlyCalendar?.custom_off_dates || [];
            
            let total_working_days = 0;
            for (let d = 1; d <= totalDaysInMonth; d++) {
                const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                const wkDay = dayNames[new Date(y, m - 1, d).getDay()];
                if (customOffDates.includes(dateStr)) continue;
                if (customOnDates.includes(dateStr)) {
                    total_working_days++;
                    continue;
                }
                if (offDays.includes(wkDay)) continue;
                total_working_days++;
            }

            setSummary({
                ...(summaryData || {}),
                total_working_days
            });
        }
        catch (e) {
            console.error("Error fetching summary stats:", e);
            setSummary(null);
        }
        finally { setSummaryLoading(false); }
    }, [month, year]);

    const fetchAttendance = useCallback(async (userId, m = month, y = year) => {
        setAttendanceLoading(true);
        try {
            const res = await hrmsApi.getUserAttendance(userId, m, y);
            setAttendanceList(res?.data || res || []);
        }
        catch { setAttendanceList([]); }
        finally { setAttendanceLoading(false); }
    }, [month, year]);

    const fetchMyAttendance = useCallback(async (m = month, y = year) => {
        setAttendanceLoading(true);
        try {
            const res = await hrmsApi.getMyAttendance(m, y);
            setAttendanceList(res?.data || res || []);
        }
        catch { setAttendanceList([]); }
        finally { setAttendanceLoading(false); }
    }, [month, year]);

    const clockIn = useCallback(async (notes) => {
        setClockLoading(true);
        try {
            const res = await hrmsApi.clockIn(notes);
            toast.success("Clocked in successfully");
            const data = res?.data !== undefined ? res.data : res;
            setToday(data);
            return true;
        } catch (e) { toast.error(e.message); return false; }
        finally { setClockLoading(false); }
    }, []);

    const clockOut = useCallback(async (notes) => {
        setClockLoading(true);
        try {
            const res = await hrmsApi.clockOut(notes);
            toast.success("Clocked out successfully");
            setToday(null);
            return true;
        } catch (e) { toast.error(e.message); return false; }
        finally { setClockLoading(false); }
    }, []);

    const fetchLeaves = useCallback(async (params) => {
        setLeavesLoading(true);
        try {
            const res = await hrmsApi.getLeaves(params);
            setLeaves(res?.data || res || []);
        }
        catch { setLeaves([]); }
        finally { setLeavesLoading(false); }
    }, []);

    const fetchMyLeaves = useCallback(async (params) => {
        setLeavesLoading(true);
        try {
            const res = await hrmsApi.getMyLeaves(params);
            setLeaves(res?.data || res || []);
        }
        catch { setLeaves([]); }
        finally { setLeavesLoading(false); }
    }, []);

    const applyLeave = useCallback(async (data) => {
        setLeaveActionLoading(true);
        try {
            await hrmsApi.applyLeave(data);
            toast.success("Leave request submitted successfully");
            return true;
        } catch (e) { toast.error(e.message); return false; }
        finally { setLeaveActionLoading(false); }
    }, []);

    const approveLeave = useCallback(async (id, admin_note, params) => {
        setLeaveActionLoading(true);
        try {
            await hrmsApi.approveLeave(id, admin_note);
            toast.success("Leave approved");
            fetchLeaves(params);
        } catch (e) { toast.error(e.message); }
        finally { setLeaveActionLoading(false); }
    }, [fetchLeaves]);

    const rejectLeave = useCallback(async (id, admin_note, params) => {
        setLeaveActionLoading(true);
        try {
            await hrmsApi.rejectLeave(id, admin_note);
            toast.success("Leave rejected");
            fetchLeaves(params);
        } catch (e) { toast.error(e.message); }
        finally { setLeaveActionLoading(false); }
    }, [fetchLeaves]);

    const fetchUserSalary = useCallback(async (userId, m = month, y = year) => {
        setSalaryLoading(true);
        try {
            const res = await hrmsApi.getUserSalary(userId, m, y);
            const data = res?.data || res;
            setSalaryRecord(data);
        }
        catch { setSalaryRecord(null); }
        finally { setSalaryLoading(false); }
    }, [month, year]);

    const fetchMySalary = useCallback(async (m = month, y = year) => {
        setSalaryLoading(true);
        try {
            const res = await hrmsApi.getMySalary(m, y);
            const data = res?.data || res;
            setSalaryRecord(Array.isArray(data) ? data[0] : data);
        }
        catch { setSalaryRecord(null); }
        finally { setSalaryLoading(false); }
    }, [month, year]);

    const calculateSalary = useCallback(async (data) => {
        setCalcLoading(true);
        try {
            const res = await hrmsApi.calculateSalary(data);
            toast.success("Salary calculated");
            const salData = res?.data || res;
            setSalaryRecord(Array.isArray(salData) ? salData[0] : salData);
            return salData;
        } catch (e) { toast.error(e.message); return null; }
        finally { setCalcLoading(false); }
    }, []);

    const fetchEmpConfig = useCallback(async (userId) => {
        setConfigLoading(true);
        try {
            const res = await hrmsApi.getEmployeeConfig(userId);
            setEmpConfig(res?.data || res);
        }
        catch { setEmpConfig(null); }
        finally { setConfigLoading(false); }
    }, []);

    const saveEmpConfig = useCallback(async (data) => {
        setConfigLoading(true);
        try {
            await hrmsApi.setEmployeeConfig(data);
            toast.success("Employee config saved");
            return true;
        } catch (e) { toast.error(e.message); return false; }
        finally { setConfigLoading(false); }
    }, []);

    const fetchDefaultOffDays = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from("hrms_default_off_days")
                .select("default_off_days")
                .order("updated_at", { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) throw error;
            setDefaultOffDaysState(data?.default_off_days || []);
        } catch (e) {
            console.error("Error fetching default off days:", e);
            setDefaultOffDaysState([]);
        }
    }, []);

    const saveDefaultOffDays = useCallback(async (days) => {
        try {
            const { data: existing } = await supabase
                .from("hrms_default_off_days")
                .select("id")
                .limit(1)
                .maybeSingle();

            let query;
            if (existing?.id) {
                query = supabase
                    .from("hrms_default_off_days")
                    .update({ default_off_days: days, updated_at: new Date().toISOString() })
                    .eq("id", existing.id);
            } else {
                query = supabase
                    .from("hrms_default_off_days")
                    .insert({ default_off_days: days, updated_at: new Date().toISOString() });
            }

            const { error } = await query;
            if (error) throw error;

            toast.success("Default off days updated");
            fetchDefaultOffDays();
            return true;
        } catch (e) {
            toast.error(e.message);
            return false;
        }
    }, [fetchDefaultOffDays]);

    const fetchMonthlyCalendar = useCallback(async (m = month, y = year) => {
        setCalLoadingState(true);
        try {
            // Fetch all records from hrms_monthly_calendar direct from Supabase
            const { data: allData, error: calendarError } = await supabase
                .from("hrms_monthly_calendar")
                .select("*");

            if (calendarError) throw calendarError;

            // Find the record for requested month and year
            const activeRecord = (allData || []).find(row => row.year === y && row.month === m);
            setMonthlyCalendarState(activeRecord || null);

            // If activeRecord has default_off_days configuration, we use it
            if (activeRecord && activeRecord.default_off_days && activeRecord.default_off_days.length > 0) {
                setDefaultOffDaysState(activeRecord.default_off_days);
            } else {
                // Otherwise fetch from default off days table
                const { data: defaultData, error: defaultError } = await supabase
                    .from("hrms_default_off_days")
                    .select("default_off_days")
                    .order("updated_at", { ascending: false })
                    .limit(1)
                    .maybeSingle();

                if (defaultError) throw defaultError;
                setDefaultOffDaysState(defaultData?.default_off_days || []);
            }
        } catch (e) {
            console.error("Error fetching monthly calendar:", e);
            setMonthlyCalendarState(null);
            setDefaultOffDaysState([]);
        } finally {
            setCalLoadingState(false);
        }
    }, [month, year]);

    const saveMonthlyCalendar = useCallback(async (payload) => {
        setCalLoadingState(true);
        try {
            // Upsert the record for the month and year
            const { error } = await supabase
                .from("hrms_monthly_calendar")
                .upsert({
                    year: payload.year,
                    month: payload.month,
                    custom_on_dates: payload.custom_on_dates || [],
                    custom_off_dates: payload.custom_off_dates || [],
                    default_off_days: payload.default_off_days || [],
                    updated_at: new Date().toISOString()
                }, { onConflict: "year,month" });

            if (error) throw error;

            toast.success("Calendar configuration saved");
            fetchMonthlyCalendar(payload.month, payload.year);
            return true;
        } catch (e) {
            toast.error(e.message);
            return false;
        } finally {
            setCalLoadingState(false);
        }
    }, [fetchMonthlyCalendar]);

    const fetchResolvedCalendar = useCallback(async (m = month, y = year) => {
        try {
            const res = await hrmsApi.getResolvedCalendar(m, y);
            setResolvedCalendarState(res?.data || res);
        } catch { setResolvedCalendarState(null); }
    }, []);

    return {
        month, setMonth, year, setYear,
        today, todayLoading, fetchToday,
        summary, summaryLoading, fetchSummary,
        attendanceList, attendanceLoading, fetchAttendance, fetchMyAttendance,
        clockLoading, clockIn, clockOut,
        leaves, leavesLoading, fetchLeaves, fetchMyLeaves, applyLeave,
        leaveActionLoading, approveLeave, rejectLeave,
        salaryRecord, salaryLoading, fetchUserSalary, fetchMySalary,
        calcLoading, calculateSalary,
        empConfig, configLoading, fetchEmpConfig, saveEmpConfig,
        defaultOffDays, saveDefaultOffDays, fetchDefaultOffDays,
        monthlyCalendar, saveMonthlyCalendar, fetchMonthlyCalendar,
        resolvedCalendar, fetchResolvedCalendar, calLoading,
    };
}

"use client";
import React, { useEffect, useState, useMemo, useRef, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import styles from "./hrms.module.scss";
import { useHrms } from "@/hooks/useHrms";
import { supabase } from "@/lib/supabaseClient";
import { fetchUsersWithRoles } from "@/api/supabaseRoles";
import CommonTable from "@/components/commonTable";
import MetricCard from "@/components/metricCard";
import StyledSelect from "@/components/styledSelect";
import CommonLoader from "@/components/commonLoader";
import PagePagination from "@/components/pagePagination";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import DeleteModal from "@/components/deleteModal";
import AdminHrmsDashboard from "./AdminHrmsDashboard";
import DirhamIcon from "@/icons/dirhamIcon";
import {
    Clock, LogIn, LogOut, CheckCircle, XCircle,
    AlertCircle, TrendingUp, Briefcase, PlusCircle,
    Filter, X as ClearIcon, ChevronDown, ChevronUp,
    Calendar,
} from "lucide-react";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const LEAVE_TYPE_LABELS = { FULL_DAY: "Full Day", HALF_DAY: "Half Day" };
const HALF_LEAVE_TYPE_LABELS = { BEFORE_LUNCH: "Before Lunch", AFTER_LUNCH: "After Lunch" };

function nowM() { return new Date().getMonth() + 1; }
function nowY() { return new Date().getFullYear(); }
function fmt(d) { return d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dubai" }) : "—"; }
function fmtDate(d) { return d ? new Date(d).toLocaleDateString("en-GB", { timeZone: "Asia/Dubai" }) : "—"; }

function getLocalDateString() {
    const d = new Date();
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

function getDaysDiff(startStr, endStr) {
    if (!startStr || !endStr) return 1;
    const start = new Date(startStr);
    const end = new Date(endStr);
    const diffTime = end - start;
    if (diffTime < 0) return 0;
    return Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

function MonthYearPicker({ month, year, onChange }) {
    const years = [];
    for (let y = nowY(); y >= 2023; y--) years.push(y);
    return (
        <div className={styles.mypicker}>
            <select className={styles.sel} value={month} onChange={(e) => onChange(+e.target.value, year)}>
                {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
            </select>
            <select className={styles.sel} value={year} onChange={(e) => onChange(month, +e.target.value)}>
                {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
        </div>
    );
}

function StatusBadge({ status }) {
    const cls = { PENDING: styles.badgePending, APPROVED: styles.badgeApproved, REJECTED: styles.badgeRejected, PRESENT: styles.badgeApproved, ABSENT: styles.badgeRejected, HALF_DAY: styles.badgePending };
    return <span className={`${styles.badge} ${cls[status] || styles.badgePending}`}>{status}</span>;
}

function ClockModal({ type, onConfirm, onClose, loading }) {
    const [note, setNote] = useState("");
    const handleSubmit = (e) => {
        e.preventDefault();
        onConfirm(note.trim() || undefined);
    };
    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHead}>
                    <h3>Clock In</h3>
                    <button className={styles.modalClose} onClick={onClose}><ClearIcon size={16} /></button>
                </div>
                <form onSubmit={handleSubmit} className={styles.modalForm}>
                    <div className={styles.formGroup}>
                        <label>Note <span style={{ fontWeight: 400, textTransform: "none", color: "#94a3b8" }}>(optional)</span></label>
                        <textarea
                            className={styles.input}
                            style={{ minHeight: 80, resize: "vertical" }}
                            placeholder="Add a note…"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                        />
                    </div>
                    <div className={styles.modalFoot}>
                        <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose}>Cancel</button>
                        <button type="submit" className={`${styles.btn} ${styles.success}`} disabled={loading}>
                            {loading ? <span className={styles.btnSpinner} /> : <><LogIn size={13} /> Clock In</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function ConfigureSalaryModal({ user, currentConfig, onClose, onSave, loading }) {
    const [salary, setSalary] = useState(currentConfig?.monthly_salary ?? "");

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(salary);
    };

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={`${styles.modal} ${styles.modalSalary}`} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHead}>
                    <h3>Configure Salary</h3>
                    <button className={styles.modalClose} onClick={onClose}><ClearIcon size={16} /></button>
                </div>
                <div className={styles.modalUserRow}>
                    <div className={styles.modalAvatar}>
                        {user.first_name?.[0]?.toUpperCase() || "E"}
                    </div>
                    <div>
                        <div className={styles.modalUserName}>{user.first_name} {user.last_name}</div>
                        <div className={styles.modalUserEmail}>{user.email}</div>
                    </div>
                </div>
                <form onSubmit={handleSubmit} className={styles.modalForm}>
                    <div className={styles.modalFormGroup}>
                        <label className={styles.modalLabel}>Monthly Salary (<DirhamIcon size={12} />)</label>
                        <div className={styles.modalInputWrap}>
                            <span className={styles.modalInputPrefix}><DirhamIcon /></span>
                            <input
                                type="number"
                                className={styles.modalInput}
                                value={salary}
                                placeholder="5000"
                                required
                                onChange={(e) => setSalary(e.target.value)}
                            />
                        </div>
                    </div>
                    <div className={styles.modalFootGap}>
                        <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose}>Cancel</button>
                        <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={loading}>
                            {loading ? <span className={styles.btnSpinner} /> : "Save Salary"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function GeofenceModal({ geofence, onClose, onSave, loading, mapsUrl, onParseMapsUrl, onGetCurrentLocation, setGeofence }) {
    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} style={{ maxWidth: 450 }} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHead}>
                    <h3>{geofence.id ? "Edit Geofence" : "Add Geofence"}</h3>
                    <button className={styles.modalClose} onClick={onClose}><ClearIcon size={16} /></button>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); onSave(); }} className={styles.modalForm}>
                    <div className={styles.formGroup}>
                        <label>Location Name</label>
                        <input
                            type="text"
                            className={styles.input}
                            value={geofence.name || ""}
                            onChange={(e) => setGeofence(p => ({ ...p, name: e.target.value }))}
                            placeholder="e.g. Dubai Office, Branch 2"
                            required
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>Paste Google Maps Link</label>
                        <input
                            type="text"
                            className={styles.input}
                            value={mapsUrl}
                            onChange={(e) => onParseMapsUrl(e.target.value)}
                            placeholder="https://www.google.com/maps/place/..."
                        />
                    </div>
                    <div className={styles.formGroup}>
                        <label>Geofence Radius (meters)</label>
                        <input
                            type="number"
                            className={styles.input}
                            value={geofence.radius !== undefined ? geofence.radius : 20}
                            onChange={(e) => setGeofence(p => ({ ...p, radius: e.target.value }))}
                            placeholder="20"
                            min="1"
                            required
                        />
                    </div>
                    <div style={{ padding: "10px", background: "#f8fafc", borderRadius: "6px", fontSize: "12px", border: "1px solid #e2e8f0", margin: "10px 0" }}>
                        <div style={{ fontWeight: 600, color: "#475569", marginBottom: "4px" }}>Coordinates:</div>
                        <div style={{ display: "flex", gap: "12px" }}>
                            <span>Lat: <strong style={{ color: "#0b56db" }}>{geofence.latitude || "Not set"}</strong></span>
                            <span>Lon: <strong style={{ color: "#0b56db" }}>{geofence.longitude || "Not set"}</strong></span>
                        </div>
                    </div>
                    <div className={styles.modalFoot}>
                        <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose}>Cancel</button>
                        <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onGetCurrentLocation}>
                            Use My Location
                        </button>
                        <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={loading || !geofence.latitude}>
                            {loading ? <span className={styles.btnSpinner} /> : "Save"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function DateConfigModal({ activeCellEdit, onClose, onApply, selectedOffDays }) {
    const isDefaultOff = selectedOffDays.includes(activeCellEdit.weekday);
    const isCurrentlyWorking = activeCellEdit.status === "regular" || activeCellEdit.status === "work";

    const handleApply = () => {
        let newStatus = "default";
        if (isCurrentlyWorking) {
            // We want to make it OFF (Holiday)
            newStatus = isDefaultOff ? "default" : "holiday";
        } else {
            // We want to make it ON (Working Day)
            newStatus = isDefaultOff ? "work" : "default";
        }
        onApply(activeCellEdit.dateStr, newStatus);
    };

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.statusModal} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 400, borderRadius: "12px" }}>
                <div className={styles.modalHead} style={{ borderBottom: "1px solid #f1f5f9", paddingBottom: "12px" }}>
                    <h3>Configure Date Status</h3>
                    <button className={styles.modalClose} onClick={onClose} type="button">
                        <ClearIcon size={16} />
                    </button>
                </div>
                <div className={styles.statusModalBody} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <Calendar size={20} color="#E5B80B" />
                        <div>
                            <div style={{ fontSize: "15px", fontWeight: 700, color: "#FFFFFF" }}>
                                {fmtDate(activeCellEdit.dateStr)}
                            </div>
                            <div style={{ fontSize: "12px", color: "#A1A1AA" }}>
                                {activeCellEdit.weekday}
                            </div>
                        </div>
                    </div>

                    <div style={{ fontSize: "14px", color: "#D4D4D8", lineHeight: "1.5" }}>
                        {isCurrentlyWorking ? (
                            <span>This day is currently scheduled as a <b>Working Day</b>. Would you like to mark it as a <b>Holiday/Off Day</b>?</span>
                        ) : (
                            <span>This day is currently scheduled as an <b>Off Day</b>. Would you like to mark it as a <b>Working Day</b>?</span>
                        )}
                    </div>

                    <div className={styles.modalFoot} style={{ borderTop: "1px solid #f1f5f9", paddingTop: "14px", marginTop: "8px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                        <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            className={`${styles.btn} ${isCurrentlyWorking ? styles.primary : styles.primary}`}
                            style={{ background: isCurrentlyWorking ? "#dc2626" : "#0b56db", borderColor: isCurrentlyWorking ? "#dc2626" : "#0b56db" }}
                            onClick={handleApply}
                        >
                            {isCurrentlyWorking ? "Mark as OFF" : "Mark as ON"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function AttendanceTable({ records, loading, isAdmin, selectedUser, users }) {
    const [expanded, setExpanded] = useState({});
    const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));

    const showEmployeeCol = isAdmin && (!selectedUser || selectedUser.value === "all" || selectedUser.value.startsWith("role:"));

    if (loading) {
        return (
            <div className={styles.attTable}>
                <table><thead><tr><th>Sr.</th>{showEmployeeCol && <th>Employee</th>}<th>Date</th><th>Clock In</th><th>Clock Out</th><th>Hours</th><th>Sessions</th><th>Status</th><th>Notes</th></tr></thead>
                    <tbody>{[...Array(5)].map((_, i) => <tr key={i}>{[...Array(8 + (showEmployeeCol ? 1 : 0))].map((__, j) => <td key={j}><div className={`${styles.skBase} ${styles.skLine}`} style={{ height: 14, width: j === 0 ? 24 : 120 }} /></td>)}</tr>)}</tbody>
                </table>
            </div>
        );
    }

    const rows = Array.isArray(records) ? records : [];
    if (rows.length === 0) {
        return <div className={styles.hint} style={{ textAlign: "center", padding: "40px 16px" }}>{showEmployeeCol ? "No attendance records found." : "Select an individual employee first."}</div>;
    }

    return (
        <div className={styles.attTable}>
            <table>
                <thead>
                    <tr>
                        <th>Sr.</th>{showEmployeeCol && <th>Employee</th>}<th>Date</th><th>Clock In</th><th>Clock Out</th><th>Hours</th><th>Sessions</th><th>Status</th><th>Notes</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, i) => {
                        const hasSessions = r.sessions?.length > 1;
                        const isOpen = expanded[r.id];
                        const u = r.user || (Array.isArray(users) ? users.find(user => user.id === r.user_id) : null);
                        const empName = u ? `${u.first_name} ${u.last_name}` : (r.employee_name || r.employeeName || "—");
                        return (
                            <React.Fragment key={r.id}>
                                <tr className={hasSessions ? styles.attRowExpandable : ""} onClick={hasSessions ? () => toggle(r.id) : undefined}>
                                    <td>{i + 1}</td>
                                    {showEmployeeCol && <td style={{ fontWeight: 600 }}>{empName}</td>}
                                    <td>{fmtDate(r.date)}</td>
                                    <td>{fmt(r.clock_in)}</td>
                                    <td>{r.clock_out ? fmt(r.clock_out) : "—"}</td>
                                    <td>{r.total_hours ?? "—"}</td>
                                    <td>
                                        {hasSessions
                                            ? <span className={styles.sessionBadge}>
                                                {r.session_count} {isOpen ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                                            </span>
                                            : <span className={styles.sessionBadge} style={{ background: "transparent", color: "#94a3b8", boxShadow: "none" }}>1</span>
                                        }
                                    </td>
                                    <td><StatusBadge status={r.status} /></td>
                                    <td style={{ fontSize: "12px", color: "#475569" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                            —
                                        </div>
                                    </td>
                                </tr>
                                {hasSessions && isOpen && r.sessions.map((s, si) => (
                                    <tr key={si} className={styles.attSessionRow}>
                                        <td />
                                        {showEmployeeCol && <td />}
                                        <td><span className={styles.sessionIdx}>Session {si + 1}</span></td>
                                        <td>{fmt(s.clock_in)}</td>
                                        <td>{s.clock_out ? fmt(s.clock_out) : "—"}</td>
                                        <td colSpan={3} />
                                        <td style={{ fontSize: "12px", color: "#475569" }}>{s.notes || "—"}</td>
                                    </tr>
                                ))}
                            </React.Fragment>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

export default function HrmsPage() {
    return (
        <Suspense fallback={
            <div className={styles.page}>
                <div className={styles.metricsSkeleton} style={{ padding: 20 }}>
                    {[...Array(6)].map((_, i) => <div key={i} className={styles.metricSkCard} />)}
                </div>
            </div>
        }>
            <HrmsInner />
        </Suspense>
    );
}

function HrmsInner() {
    const searchParams = useSearchParams();
    const authState = useSelector((s) => s.auth);
    const permissions = authState.permissions;
    const reduxUser = authState.user;

    const userRole = (reduxUser?.roles?.name || authState?.allRoles?.[reduxUser?.role_id] || "").toLowerCase().trim();
    const hasNoRestrictions = userRole === "admin";
    const isSales = userRole === "sales";

    const canViewDashboard = hasNoRestrictions || (permissions && permissions.includes("hrms_dashboard"));
    const canViewAttendance = hasNoRestrictions || (permissions && permissions.includes("hrms_attendance"));
    const canViewLeaves = hasNoRestrictions || (permissions && permissions.includes("hrms_leaves"));
    const canViewSalary = hasNoRestrictions || (permissions && permissions.includes("hrms_salary"));
    const canViewConfig = !isSales && (hasNoRestrictions || (permissions && permissions.includes("hrms_config")));
    const canViewCalendar = canViewConfig;

    const canManageAttendance = !isSales && (hasNoRestrictions || (permissions && permissions.includes("manage_attendance")));
    const canManageLeaves = !isSales && (hasNoRestrictions || (permissions && permissions.includes("manage_leaves")));
    const canManageSalary = !isSales && (hasNoRestrictions || (permissions && permissions.includes("manage_salary")));

    const hasManagerPrivileges = canManageAttendance || canManageLeaves || canManageSalary || canViewConfig;

    const firstAllowedTab = useMemo(() => {
        if (canViewDashboard) return "dashboard";
        if (canViewAttendance) return "attendance";
        if (canViewLeaves) return "leaves";
        if (canViewSalary) return "salary";
        if (canViewConfig) return "config";
        if (canViewCalendar) return "calendar";
        return "attendance";
    }, [canViewDashboard, canViewAttendance, canViewLeaves, canViewSalary, canViewConfig, canViewCalendar]);

    const [activeTab, setActiveTab] = useState("attendance");

    useEffect(() => {
        const requested = searchParams.get("tab");
        if (!permissions) {
            if (requested) setActiveTab(requested);
            return;
        }

        const isAllowed =
            (requested === "dashboard" && canViewDashboard) ||
            (requested === "attendance" && canViewAttendance) ||
            (requested === "leaves" && canViewLeaves) ||
            (requested === "salary" && canViewSalary) ||
            (requested === "config" && canViewConfig) ||
            (requested === "calendar" && canViewCalendar);

        if (isAllowed) {
            setActiveTab(requested);
        } else {
            setActiveTab(firstAllowedTab);
        }
    }, [searchParams, permissions, firstAllowedTab, canViewDashboard, canViewAttendance, canViewLeaves, canViewSalary, canViewConfig, canViewCalendar]);

    const {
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
    } = useHrms();

    const verifyLocation = (onSuccess) => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by this browser.");
            return;
        }

        function calculateDistance(lat1, lon1, lat2, lon2) {
            const R = 6371e3; // Earth radius in meters
            const phi1 = (lat1 * Math.PI) / 180;
            const phi2 = (lat2 * Math.PI) / 180;
            const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
            const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

            const a =
                Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
                Math.cos(phi1) * Math.cos(phi2) *
                Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

            return R * c; // Distance in meters
        }

        const toastId = toast.loading("Verifying your location...");

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLat = position.coords.latitude;
                const userLon = position.coords.longitude;
                toast.dismiss(toastId);

                if (officeLocations.length === 0) {
                    const distance = calculateDistance(userLat, userLon, 25.2048, 55.2708);
                    if (distance <= 20) {
                        onSuccess();
                    } else {
                        toast.error("Access Denied: You are not within the office location.");
                    }
                    return;
                }

                let inRange = false;
                for (const office of officeLocations) {
                    const lat = parseFloat(office.latitude);
                    const lon = parseFloat(office.longitude);
                    const rad = office.radius ? parseFloat(office.radius) : 20;
                    const distance = calculateDistance(userLat, userLon, lat, lon);
                    if (distance <= rad) {
                        inRange = true;
                        break;
                    }
                }

                if (inRange) {
                    onSuccess();
                } else {
                    toast.error("Access Denied: You are not within the office location.");
                }
            },
            (error) => {
                toast.dismiss(toastId);
                console.error("Location error:", error);
                toast.error("Location permission denied. Please allow location access to clock in/out.");
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            }
        );
    };

    const [officeLocations, setOfficeLocations] = useState([]);
    const [editingGeofence, setEditingGeofence] = useState(null);
    const [mapsUrl, setMapsUrl] = useState("");
    const [locSaving, setLocSaving] = useState(false);
    const [deleteGeofenceTarget, setDeleteGeofenceTarget] = useState(null);
    const [isDeletingGeofence, setIsDeletingGeofence] = useState(false);

    const handleParseMapsUrl = (url) => {
        setMapsUrl(url);
        if (!url) return;

        // Regex patterns to parse lat/lng from Google Maps URLs
        const regex1 = /@(-?\d+\.\d+),(-?\d+\.\d+)/;
        const regex2 = /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/;
        const regex3 = /ll=(-?\d+\.\d+),(-?\d+\.\d+)/;

        const match = url.match(regex1) || url.match(regex2) || url.match(regex3);

        if (match) {
            const lat = parseFloat(match[1]);
            const lon = parseFloat(match[2]);
            setEditingGeofence(p => ({
                ...p,
                latitude: lat,
                longitude: lon
            }));
            toast.success(`Coordinates parsed: Lat ${lat.toFixed(5)}, Lon ${lon.toFixed(5)}`);
        } else {
            if (url.includes("maps.app.goo.gl")) {
                toast.error("Short URL detected. Please open the link in your browser first and copy the long URL from the address bar.");
            } else {
                toast.error("Could not parse coordinates. Please verify the URL format.");
            }
        }
    };

    const fetchOfficeLocation = useCallback(async () => {
        if (!supabase) return;
        try {
            const { data, error } = await supabase
                .from("hrms_office_location")
                .select("*")
                .order("updated_at", { ascending: true });
            if (error) throw error;
            setOfficeLocations(data || []);
        } catch (e) {
            console.error("Error fetching office locations:", e);
        }
    }, []);

    const handleSaveOfficeLocation = async () => {
        if (!editingGeofence.latitude || !editingGeofence.longitude) {
            toast.error("Please enter both latitude and longitude.");
            return;
        }

        setLocSaving(true);
        try {
            const payload = {
                latitude: parseFloat(editingGeofence.latitude),
                longitude: parseFloat(editingGeofence.longitude),
                name: editingGeofence.name || "Office",
                radius: editingGeofence.radius ? parseFloat(editingGeofence.radius) : 20,
                map_url: mapsUrl || null,
                updated_at: new Date().toISOString()
            };

            let error;
            if (editingGeofence.id) {
                const res = await supabase
                    .from("hrms_office_location")
                    .update(payload)
                    .eq("id", editingGeofence.id);
                error = res.error;
            } else {
                const res = await supabase
                    .from("hrms_office_location")
                    .insert(payload);
                error = res.error;
            }

            if (error) throw error;
            toast.success("Office location saved successfully!");
            setEditingGeofence(null);
            setMapsUrl("");
            fetchOfficeLocation();
        } catch (err) {
            toast.error(err.message || "Failed to save office location.");
        } finally {
            setLocSaving(false);
        }
    };

    const handleDeleteGeofence = async () => {
        if (!deleteGeofenceTarget) return;
        setIsDeletingGeofence(true);
        try {
            const { error } = await supabase
                .from("hrms_office_location")
                .delete()
                .eq("id", deleteGeofenceTarget.id);
            if (error) throw error;
            toast.success("Office location deleted.");
            setDeleteGeofenceTarget(null);
            fetchOfficeLocation();
        } catch (err) {
            toast.error(err.message || "Failed to delete office location.");
        } finally {
            setIsDeletingGeofence(false);
        }
    };

    const handleGetCurrentLocation = () => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by this browser.");
            return;
        }
        const toastId = toast.loading("Fetching current location...");
        navigator.geolocation.getCurrentPosition(
            (position) => {
                toast.dismiss(toastId);
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;
                setEditingGeofence(p => ({
                    ...p,
                    latitude: lat,
                    longitude: lon
                }));
                const generatedUrl = `https://www.google.com/maps?q=${lat},${lon}`;
                setMapsUrl(generatedUrl);
                toast.success("Coordinates captured successfully!");
            },
            (error) => {
                toast.dismiss(toastId);
                toast.error("Failed to fetch current location. Please paste a Google Maps URL instead.");
            },
            { enableHighAccuracy: true }
        );
    };

    useEffect(() => {
        fetchOfficeLocation();
    }, [fetchOfficeLocation]);

    const [users, setUsers] = useState([]);
    const [usersLoading, setUsersLoading] = useState(false);
    const [userSearch, setUserSearch] = useState("");
    const [selectedUser, setSelectedUser] = useState({ value: "all", label: "All Employees", email: "All configured employees" });
    const initDone = useRef(false);

    const [attFilters, setAttFilters] = useState({ month: nowM(), year: nowY() });
    const [attApplied, setAttApplied] = useState({ month: nowM(), year: nowY() });

    const [dashFilters, setDashFilters] = useState({ month: nowM(), year: nowY() });

    const [leaveFilters, setLeaveFilters] = useState({ month: nowM(), year: nowY(), status: "", user_id: "" });
    const [leaveApplied, setLeaveApplied] = useState({ month: nowM(), year: nowY(), status: "", user_id: "" });

    const [salFilters, setSalFilters] = useState({ month: nowM(), year: nowY() });
    const [salApplied, setSalApplied] = useState({ month: nowM(), year: nowY() });

    useEffect(() => {
        const handleStatusChanged = () => {
            fetchToday();
            fetchMyAttendance(attApplied.month, attApplied.year);
        };
        window.addEventListener("clock_status_changed", handleStatusChanged);
        return () => window.removeEventListener("clock_status_changed", handleStatusChanged);
    }, [fetchToday, fetchMyAttendance, attApplied.month, attApplied.year]);
    const [calcMonth, setCalcMonth] = useState(nowM());
    const [calcYear, setCalcYear] = useState(nowY());

    const [showLeaveModal, setShowLeaveModal] = useState(false);
    const [leaveForm, setLeaveForm] = useState({ start_date: getLocalDateString(), end_date: getLocalDateString(), leave_type: "FULL_DAY", half_day_session: "", reason: "" });

    // Leave action modal state
    const [leaveActionModal, setLeaveActionModal] = useState(null); // { id } | null
    const [adminNote, setAdminNote] = useState("");
    const [submittingAction, setSubmittingAction] = useState(null); // 'approve' | 'reject' | null

    const [clockModal, setClockModal] = useState(null);
    const [editingUserSalary, setEditingUserSalary] = useState(null);

    const [configForm, setConfigForm] = useState({ monthly_salary: "", start_time: "", end_time: "", ot_rate: "", break_time: "" });

    // Calendar & Default Off Days local UI States
    const [selectedOffDays, setSelectedOffDays] = useState([]);
    const [calMonth, setCalMonth] = useState(nowM());
    const [calYear, setCalYear] = useState(nowY());
    const [customOnDates, setCustomOnDates] = useState([]);
    const [customOffDates, setCustomOffDates] = useState([]);
    const [activeCellEdit, setActiveCellEdit] = useState(null); // { dateString, dayNumber, currentStatus }

    const isPastMonth = useMemo(() => {
        const d = new Date();
        const currentYear = d.getFullYear();
        const currentMonth = d.getMonth() + 1; // 1-indexed
        if (calYear < currentYear) return true;
        if (calYear === currentYear && calMonth < currentMonth) return true;
        return false;
    }, [calMonth, calYear]);

    useEffect(() => {
        setActiveCellEdit(null);
    }, [calMonth, calYear]);

    const getCalendarCells = useMemo(() => {
        const cells = [];
        const startDayIndex = (new Date(calYear, calMonth - 1, 1).getDay() + 6) % 7; // Monday = 0, Sunday = 6
        const totalDays = new Date(calYear, calMonth, 0).getDate();
        const prevMonthTotalDays = new Date(calYear, calMonth - 1, 0).getDate();

        const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

        // Prev month padding days
        for (let i = startDayIndex - 1; i >= 0; i--) {
            const d = prevMonthTotalDays - i;
            let m = calMonth - 1;
            let y = calYear;
            if (m === 0) { m = 12; y--; }
            const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const wkDay = dayNames[new Date(y, m - 1, d).getDay()];

            cells.push({
                day: d,
                month: m,
                year: y,
                isCurrentMonth: false,
                dateStr,
                weekday: wkDay,
            });
        }

        // Current month days
        for (let d = 1; d <= totalDays; d++) {
            const dateStr = `${calYear}-${String(calMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const wkDay = dayNames[new Date(calYear, calMonth - 1, d).getDay()];
            cells.push({
                day: d,
                month: calMonth,
                year: calYear,
                isCurrentMonth: true,
                dateStr,
                weekday: wkDay,
            });
        }

        // Next month padding days
        const remaining = 42 - cells.length;
        for (let d = 1; d <= remaining; d++) {
            let m = calMonth + 1;
            let y = calYear;
            if (m === 13) { m = 1; y++; }
            const dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const wkDay = dayNames[new Date(y, m - 1, d).getDay()];
            cells.push({
                day: d,
                month: m,
                year: y,
                isCurrentMonth: false,
                dateStr,
                weekday: wkDay,
            });
        }

        return cells;
    }, [calMonth, calYear]);

    const getCellStatus = (cell) => {
        if (customOffDates.includes(cell.dateStr)) {
            return "holiday";
        }
        if (customOnDates.includes(cell.dateStr)) {
            return "work";
        }
        if (selectedOffDays.includes(cell.weekday)) {
            return "default-off";
        }
        return "regular";
    };

    const monthStats = useMemo(() => {
        let working = 0;
        let nonWorking = 0;
        getCalendarCells.forEach(cell => {
            if (cell.isCurrentMonth) {
                const status = getCellStatus(cell);
                if (status === "work" || status === "regular") {
                    working++;
                } else {
                    nonWorking++;
                }
            }
        });
        return { working, nonWorking };
    }, [getCalendarCells, customOffDates, customOnDates, selectedOffDays]);

    const [leavesPage, setLeavesPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    const paginatedLeaves = useMemo(() => {
        const list = Array.isArray(leaves) ? leaves : [];
        const start = (leavesPage - 1) * ITEMS_PER_PAGE;
        return list.slice(start, start + ITEMS_PER_PAGE);
    }, [leaves, leavesPage]);

    const [configPage, setConfigPage] = useState(1);
    const configItemsPerPage = 10;

    const paginatedEmployees = useMemo(() => {
        const list = Array.isArray(users) ? users : [];
        const start = (configPage - 1) * configItemsPerPage;
        return list.slice(start, start + configItemsPerPage);
    }, [users, configPage]);

    useEffect(() => {
        setLeavesPage(1);
        setConfigPage(1);
    }, [leaveApplied, activeTab]);


    useEffect(() => {
        if (!hasManagerPrivileges) return;
        const t = setTimeout(async () => {
            setUsersLoading(true);
            try {
                const res = await fetchUsersWithRoles({ page: 1, limit: 100, search: userSearch || "", permission_name: "hrms_attendance" });
                const filteredUsers = (res.data || []).filter((u) => {
                    const roleName = u.roles?.name?.toLowerCase() || "";
                    return roleName !== "admin";
                });
                setUsers(filteredUsers);
                if (!initDone.current) {
                    initDone.current = true;
                }
            } catch { /* silent */ } finally { setUsersLoading(false); }
        }, 300);
        return () => clearTimeout(t);
    }, [userSearch, hasManagerPrivileges]);

    const userOptions = useMemo(() => {
        const options = [
            { value: "all", label: "All Employees", email: "All configured employees" }
        ];

        // Add users
        users.forEach((u) => {
            options.push({
                value: u.id,
                label: `${u.first_name} ${u.last_name}`,
                email: u.email
            });
        });

        return options;
    }, [users]);

    useEffect(() => { fetchToday(); }, [fetchToday]);
    useEffect(() => { fetchSummary(nowM(), nowY()); }, [fetchSummary]);

    useEffect(() => {
        if (activeTab === "dashboard" && !hasManagerPrivileges) {
            fetchSummary(dashFilters.month || nowM(), dashFilters.year || nowY());
        }
        if (activeTab === "attendance") {
            if (canManageAttendance) {
                const uId = (selectedUser?.value === "all" || !selectedUser?.value) ? undefined : selectedUser.value;
                if (!selectedUser?.value || !selectedUser.value.startsWith("role:")) {
                    fetchAttendance(uId, attApplied.month, attApplied.year);
                }
            }
            else fetchMyAttendance(attApplied.month, attApplied.year);
        }
        if (activeTab === "leaves") {
            if (canManageLeaves) fetchLeaves({ month: leaveApplied.month, year: leaveApplied.year, ...(leaveApplied.status ? { status: leaveApplied.status } : {}), ...(leaveApplied.user_id ? { user_id: leaveApplied.user_id } : {}) });
            else fetchMyLeaves({ month: leaveApplied.month, year: leaveApplied.year, ...(leaveApplied.status ? { status: leaveApplied.status } : {}) });
        }
        if (activeTab === "salary") {
            if (!canManageSalary) fetchMySalary(salApplied.month || nowM(), salApplied.year || nowY());
        }
        if (activeTab === "calendar" && canViewCalendar) {
            fetchDefaultOffDays();
            fetchMonthlyCalendar(calMonth, calYear);
        }
        if (activeTab === "config" && canViewConfig && selectedUser && !selectedUser.value.startsWith("role:")) {
            const uId = selectedUser.value === "all" ? undefined : selectedUser.value;
            fetchEmpConfig(uId);
            if (selectedUser.value === "all") {
                fetchDefaultOffDays();
                fetchMonthlyCalendar(calMonth, calYear);
            }
        }
    }, [activeTab, selectedUser?.value, attApplied, leaveApplied, salApplied, canManageAttendance, canManageLeaves, canManageSalary, canViewConfig, hasManagerPrivileges, calMonth, calYear]); // eslint-disable-line

    useEffect(() => {
        if ((activeTab === "config" && selectedUser?.value === "all") || activeTab === "calendar") {
            fetchMonthlyCalendar(calMonth, calYear);
        }
    }, [activeTab, selectedUser?.value, calMonth, calYear, fetchMonthlyCalendar]);

    useEffect(() => {
        setCustomOnDates(monthlyCalendar?.custom_on_dates || []);
        setCustomOffDates(monthlyCalendar?.custom_off_dates || []);
        if (monthlyCalendar?.default_off_days && monthlyCalendar.default_off_days.length > 0) {
            setSelectedOffDays(monthlyCalendar.default_off_days);
        } else if (Array.isArray(defaultOffDays)) {
            setSelectedOffDays(defaultOffDays);
        } else {
            setSelectedOffDays([]);
        }
    }, [monthlyCalendar, defaultOffDays]);

    const handleToggleOffDay = (day) => {
        setSelectedOffDays(prev =>
            prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
        );
    };

    const handleSaveCalendar = async () => {
        await saveMonthlyCalendar({
            year: calYear,
            month: calMonth,
            custom_on_dates: customOnDates,
            custom_off_dates: customOffDates,
            default_off_days: selectedOffDays,
        });
    };

    // Auto-recalculate salary when month/year pickers change (admin)
    useEffect(() => {
        if (activeTab === "salary" && canManageSalary) {
            const uId = (selectedUser?.value === "all" || !selectedUser?.value) ? undefined : selectedUser.value;
            if (!selectedUser?.value || !selectedUser.value.startsWith("role:")) {
                if (uId) {
                    calculateSalary({ user_id: uId, month: calcMonth, year: calcYear });
                } else {
                    fetchUserSalary(undefined, calcMonth, calcYear);
                }
            }
        }
    }, [activeTab, selectedUser?.value, calcMonth, calcYear, canManageSalary]); // eslint-disable-line

    useEffect(() => {
        if (empConfig && !Array.isArray(empConfig)) {
            const rawBreak = empConfig.break_time;
            let breakVal = "";
            if (rawBreak != null && rawBreak !== "") {
                // handle legacy "HH:MM" time string stored in DB
                if (typeof rawBreak === "string" && rawBreak.includes(":")) {
                    const [h, m] = rawBreak.split(":").map(Number);
                    breakVal = String(h + m / 60);
                } else {
                    breakVal = String(rawBreak);
                }
            }
            setConfigForm({ monthly_salary: empConfig.monthly_salary ?? "", start_time: empConfig.start_time ?? "", end_time: empConfig.end_time ?? "", ot_rate: empConfig.ot_rate ?? "", break_time: breakVal });
        }
        else setConfigForm({ monthly_salary: "", start_time: "", end_time: "", ot_rate: "", break_time: "" });
    }, [empConfig]);

    useHeaderContent(() => {
        if (!hasManagerPrivileges) return null;
        if (activeTab === "dashboard") return null;
        if (activeTab === "calendar") return null;
        if (activeTab === "config") return null;
        return (
            <div style={{ minWidth: 220, maxWidth: 320, width: "100%" }}>
                <StyledSelect
                    options={userOptions} value={selectedUser}
                    onChange={(val) => setSelectedUser(val || { value: "all", label: "All Employees", email: "All configured employees" })} onInputChange={setUserSearch}
                    isLoading={usersLoading} placeholder="Select employee…" isClearable
                    formatOptionLabel={(opt) => (
                        <div className={styles.userOpt}>
                            <div className={styles.userOptAvatar}>{opt.label?.[0]?.toUpperCase() || "U"}</div>
                            <div>
                                <div className={styles.userOptName}>{opt.label}</div>
                                <div className={styles.userOptEmail}>{opt.email}</div>
                            </div>
                        </div>
                    )}
                />
            </div>
        );
    }, [userOptions, selectedUser?.value, usersLoading, hasManagerPrivileges, activeTab]);

    const applyDashFilters = () => fetchSummary(dashFilters.month || null, dashFilters.year || null);
    const clearDashFilters = () => { setDashFilters({ month: nowM(), year: nowY() }); fetchSummary(nowM(), nowY()); };

    const applyAttFilters = () => setAttApplied({ month: attFilters.month, year: attFilters.year });
    const clearAttFilters = () => { setAttFilters({ month: nowM(), year: nowY() }); setAttApplied({ month: nowM(), year: nowY() }); };

    const applyLeaveFilters = () => setLeaveApplied({ month: leaveFilters.month, year: leaveFilters.year, status: leaveFilters.status, user_id: leaveFilters.user_id });
    const clearLeaveFilters = () => {
        setLeaveFilters({ month: nowM(), year: nowY(), status: "", user_id: "" });
        setLeaveApplied({ month: nowM(), year: nowY(), status: "", user_id: "" });
    };

    const applySalFilters = () => setSalApplied({ month: salFilters.month, year: salFilters.year });
    const clearSalFilters = () => { setSalFilters({ month: nowM(), year: nowY() }); setSalApplied({ month: nowM(), year: nowY() }); };

    useEffect(() => {
        setAttFilters({ month: nowM(), year: nowY() });
        setAttApplied({ month: nowM(), year: nowY() });
        setLeaveFilters({ month: nowM(), year: nowY(), status: "", user_id: "" });
        setLeaveApplied({ month: nowM(), year: nowY(), status: "", user_id: "" });
        setSalFilters({ month: nowM(), year: nowY() });
        setSalApplied({ month: nowM(), year: nowY() });
        setDashFilters({ month: nowM(), year: nowY() });
        if (activeTab === "config") {
            setSelectedUser({ value: "all", label: "All Employees", email: "All configured employees" });
        }
    }, [activeTab]);

    const handleApplyLeave = async (e) => {
        e.preventDefault();
        const today = getLocalDateString();
        if (leaveForm.start_date < today) {
            toast.error("Cannot apply leave for a past date");
            return;
        }
        if (leaveForm.leave_type === "FULL_DAY" && leaveForm.end_date < leaveForm.start_date) {
            toast.error("End date cannot be before start date");
            return;
        }

        const totalDays = leaveForm.leave_type === "HALF_DAY"
            ? 0.5
            : getDaysDiff(leaveForm.start_date, leaveForm.end_date);

        const ok = await applyLeave({
            ...leaveForm,
            leave_date: leaveForm.start_date,
            total_days: totalDays
        });

        if (ok) {
            setShowLeaveModal(false);
            setLeaveForm({
                start_date: getLocalDateString(),
                end_date: getLocalDateString(),
                leave_type: "FULL_DAY",
                half_day_session: "",
                reason: ""
            });
            fetchMyLeaves({ month: leaveApplied.month, year: leaveApplied.year, ...(leaveApplied.status ? { status: leaveApplied.status } : {}) });
        }
    };

    const handleConfigSave = async () => {
        if (!selectedUser) return;
        const ok = await saveEmpConfig({
            user_id: selectedUser.value,
            monthly_salary: +configForm.monthly_salary,
            start_time: configForm.start_time,
            end_time: configForm.end_time,
            ot_rate: configForm.ot_rate !== "" ? +configForm.ot_rate : 0,
            break_time: configForm.break_time !== "" ? +configForm.break_time : 0,
        });
        if (ok) {
            const uId = selectedUser.value === "all" ? undefined : selectedUser.value;
            fetchEmpConfig(uId);
        }
    };

    const leaveCurrentParams = { month: leaveApplied.month, year: leaveApplied.year, ...(leaveApplied.status ? { status: leaveApplied.status } : {}), ...(leaveApplied.user_id ? { user_id: leaveApplied.user_id } : {}) };
    const years = [];
    for (let y = nowY(); y >= 2023; y--) years.push(y);

    return (
        <div className={styles.page}>
            {/* Clock strip - for all roles except admin */}
            {userRole !== "admin" && (
                <div className={styles.clockStrip}>
                    <div className={styles.clockInfo}>
                        <Clock size={15} />
                        <span className={styles.clockLabel}>Today</span>
                        {todayLoading
                            ? <div className={styles.clockSkeleton} />
                            : today
                                ? <>
                                    <span>In: <b>{fmt(today.clock_in)}</b></span>
                                    <span>Out: <b>{today.clock_out ? fmt(today.clock_out) : "—"}</b></span>
                                    {today.status && <StatusBadge status={today.status} />}
                                </>
                                : <span className={styles.muted}>No record yet</span>
                        }
                    </div>
                    <div className={styles.clockBtns}>
                        <button className={`${styles.btn} ${styles.success}`} onClick={() => verifyLocation(() => setClockModal("in"))} disabled={clockLoading || (!!today?.clock_in && !today?.clock_out)}>
                            <LogIn size={13} /> Clock In
                        </button>
                        <button className={`${styles.btn} ${styles.danger}`} onClick={() => verifyLocation(async () => { const ok = await clockOut(); if (ok) { fetchToday(); fetchMyAttendance(attApplied.month, attApplied.year); } })} disabled={clockLoading || !today?.clock_in || !!today?.clock_out}>
                            <LogOut size={13} /> Clock Out
                        </button>
                    </div>
                </div>
            )}

            <div className={`${styles.content} ${activeTab === "calendar" ? styles.calendarTabContent :
                (activeTab === "config" && selectedUser && selectedUser.value !== "all") ? styles.singleConfigContent : ""
                }`}>
                {activeTab === "dashboard" && (
                    hasManagerPrivileges ? (
                        <AdminHrmsDashboard />
                    ) : (
                        <div className={styles.dashSection}>
                            <div className={styles.filterCard}>
                                <div className={styles.filterRow}>
                                    <div className={styles.filterGroup}>
                                        <label>Month</label>
                                        <select className={styles.sel} value={dashFilters.month} onChange={(e) => setDashFilters(p => ({ ...p, month: +e.target.value }))}>
                                            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.filterGroup}>
                                        <label>Year</label>
                                        <select className={styles.sel} value={dashFilters.year} onChange={(e) => setDashFilters(p => ({ ...p, year: +e.target.value }))}>
                                            {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.filterActions}>
                                        <button className={`${styles.btn} ${styles.primary}`} onClick={applyDashFilters}><Filter size={13} /> Apply</button>
                                        <button className={`${styles.btn} ${styles.ghost}`} onClick={clearDashFilters}><ClearIcon size={13} /> Reset</button>
                                    </div>
                                </div>
                            </div>
                            {summaryLoading
                                ? <div className={styles.metricsSkeleton}>
                                    {[...Array(6)].map((_, i) => <div key={i} className={styles.metricSkCard} />)}
                                </div>
                                : summary
                                    ? <div className={styles.metrics}>
                                        <MetricCard title="Total Working Days" value={summary.total_working_days ?? 0} type="primary" icon={Calendar} />
                                        <MetricCard title="Days Present" value={summary.days_present ?? 0} type="success" icon={CheckCircle} />
                                        <MetricCard title="Half Days" value={summary.half_days ?? 0} type="info" icon={AlertCircle} />
                                        <MetricCard title="Total Hours" value={`${summary.total_hours ?? 0}h`} type="primary" icon={TrendingUp} />
                                        <MetricCard title="Leaves Taken" value={summary.leaves_taken ?? 0} type="secondary" icon={Briefcase} />
                                    </div>
                                    : <div className={styles.muted}>No summary data available for this period.</div>
                            }
                        </div>
                    )
                )}

                {activeTab === "attendance" && (
                    <div>
                        <div className={styles.filterCard}>
                            <div className={styles.filterRow}>
                                <div className={styles.filterGroup}>
                                    <label>Month</label>
                                    <select className={styles.sel} value={attFilters.month ?? ""} onChange={(e) => setAttFilters(p => ({ ...p, month: e.target.value ? +e.target.value : null }))}>
                                        <option value="">Any</option>
                                        {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                    </select>
                                </div>
                                <div className={styles.filterGroup}>
                                    <label>Year</label>
                                    <select className={styles.sel} value={attFilters.year ?? ""} onChange={(e) => setAttFilters(p => ({ ...p, year: e.target.value ? +e.target.value : null }))}>
                                        <option value="">Any</option>
                                        {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                </div>
                                <div className={styles.filterActions}>
                                    <button className={`${styles.btn} ${styles.primary}`} onClick={applyAttFilters}><Filter size={13} /> Apply</button>
                                    <button className={`${styles.btn} ${styles.ghost}`} onClick={clearAttFilters}><ClearIcon size={13} /> Clear</button>
                                </div>
                            </div>
                        </div>
                        {canManageAttendance && (selectedUser?.value && selectedUser.value.startsWith("role:")) ? (
                            <div className={styles.hint}>Role selection is not supported for attendance.</div>
                        ) : (
                            <AttendanceTable records={attendanceList} loading={attendanceLoading} isAdmin={canManageAttendance} selectedUser={selectedUser} users={users} />
                        )}
                    </div>
                )}

                {activeTab === "leaves" && (
                    <div>
                        <div className={styles.filterCard}>
                            <div className={styles.filterRow}>
                                <div className={styles.filterGroup}>
                                    <label>Month</label>
                                    <select className={styles.sel} value={leaveFilters.month ?? ""} onChange={(e) => setLeaveFilters(p => ({ ...p, month: e.target.value ? +e.target.value : null }))}>
                                        <option value="">Any</option>
                                        {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                    </select>
                                </div>
                                <div className={styles.filterGroup}>
                                    <label>Year</label>
                                    <select className={styles.sel} value={leaveFilters.year ?? ""} onChange={(e) => setLeaveFilters(p => ({ ...p, year: e.target.value ? +e.target.value : null }))}>
                                        <option value="">Any</option>
                                        {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                </div>
                                <div className={styles.filterGroup}>
                                    <label>Status</label>
                                    <select className={styles.sel} value={leaveFilters.status} onChange={(e) => setLeaveFilters(p => ({ ...p, status: e.target.value }))}>
                                        <option value="">Any</option>
                                        <option value="PENDING">Pending</option>
                                        <option value="APPROVED">Approved</option>
                                        <option value="REJECTED">Rejected</option>
                                    </select>
                                </div>
                                {canManageLeaves && (
                                    <div className={styles.filterGroup}>
                                        <label>Employee</label>
                                        <select className={styles.sel} value={leaveFilters.user_id} onChange={(e) => setLeaveFilters(p => ({ ...p, user_id: e.target.value }))}>
                                            <option value="">All</option>
                                            {users.map((u) => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
                                        </select>
                                    </div>
                                )}
                                <div className={styles.filterActions}>
                                    <button className={`${styles.btn} ${styles.primary}`} onClick={applyLeaveFilters}><Filter size={13} /> Apply</button>
                                    <button className={`${styles.btn} ${styles.ghost}`} onClick={clearLeaveFilters}><ClearIcon size={13} /> Clear</button>
                                </div>
                                {permissions && permissions.includes("hrms_leaves") && (
                                    <button className={`${styles.btn} ${styles.primary} ${styles.mlAuto}`} onClick={() => { setLeaveForm({ start_date: getLocalDateString(), end_date: getLocalDateString(), leave_type: "FULL_DAY", half_day_session: "", reason: "" }); setShowLeaveModal(true); }}>
                                        <PlusCircle size={13} /> Apply Leave
                                    </button>
                                )}
                            </div>
                        </div>

                        <CommonTable
                            columns={canManageLeaves
                                ? ["Sr.", "Employee", "Date", "Total Days", "Type", "Half Day Session", "Reason", "Status", "Actions"]
                                : ["Sr.", "Date", "Total Days", "Type", "Half Day Session", "Reason", "Status"]
                            }
                            loading={leavesLoading}
                            emptyMessage="No leave requests"
                            emptyDescription="No leaves found for this filter."
                            rows={paginatedLeaves.map((r, i) => {
                                const base = [
                                    (leavesPage - 1) * ITEMS_PER_PAGE + i + 1,
                                    ...(canManageLeaves ? [r.user?.employee_name ? `${r.user.first_name} ${r.user.last_name}` : (r.employee_name || "—")] : []),
                                    r.start_date && r.end_date
                                        ? r.start_date === r.end_date
                                            ? fmtDate(r.start_date)
                                            : `${fmtDate(r.start_date)} to ${fmtDate(r.end_date)}`
                                        : fmtDate(r.leave_date),
                                    r.total_days !== undefined && r.total_days !== null
                                        ? `${r.total_days} ${r.total_days === 1 ? "day" : "days"}`
                                        : "1 day",
                                    LEAVE_TYPE_LABELS[r.leave_type] || r.leave_type,
                                    HALF_LEAVE_TYPE_LABELS[r.half_day_session] || "—",
                                    <span key={`rs-${r.id}`} className={styles.trunc} title={r.reason}>{r.reason || "—"}</span>,
                                    <StatusBadge key={`st-${r.id}`} status={r.status} />,
                                ];
                                if (canManageLeaves) {
                                    const isPending = r.status === "PENDING";
                                    base.push(
                                        <button
                                            key={`ac-${r.id}`}
                                            className={`${styles.btn} ${styles.primary} ${styles.sm}`}
                                            disabled={!isPending || leaveActionLoading || submittingAction !== null}
                                            title={!isPending ? `Already ${r.status}` : "Update Status"}
                                            onClick={() => { setLeaveActionModal({ id: r.id }); setAdminNote(""); setSubmittingAction(null); }}
                                        >
                                            {!isPending ? `Updated` : "Update Status"}
                                        </button>
                                    );
                                }
                                return base;
                            })}
                        />
                        {leaves.length > ITEMS_PER_PAGE && (
                            <div className={styles.paginationWrapper}>
                                <PagePagination
                                    currentPage={leavesPage}
                                    totalPages={Math.ceil(leaves.length / ITEMS_PER_PAGE)}
                                    itemsPerPage={ITEMS_PER_PAGE}
                                    totalItems={leaves.length}
                                    onPageChange={setLeavesPage}
                                />
                            </div>
                        )}

                        {/* Apply Leave modal (employee only) */}
                        {showLeaveModal && (
                            <div className={styles.overlay} onClick={() => { setShowLeaveModal(false); setLeaveForm({ start_date: getLocalDateString(), end_date: getLocalDateString(), leave_type: "FULL_DAY", half_day_session: "", reason: "" }); }}>
                                <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                                    <div className={styles.modalHead}>
                                        <h3>Apply for Leave</h3>
                                        <button className={styles.modalClose} onClick={() => setShowLeaveModal(false)}><ClearIcon size={16} /></button>
                                    </div>
                                    <form onSubmit={handleApplyLeave} className={styles.modalForm}>
                                        <div className={styles.formGroup}>
                                            <label>Leave Type</label>
                                            <select className={styles.selForm} value={leaveForm.leave_type} onChange={(e) => setLeaveForm(p => {
                                                const newType = e.target.value;
                                                return newType === "HALF_DAY" ? { ...p, leave_type: newType, half_day_session: "BEFORE_LUNCH" } : { ...p, leave_type: newType };
                                            })}>
                                                <option value="FULL_DAY">Full Day</option>
                                                <option value="HALF_DAY">Half Day</option>
                                            </select>
                                        </div>

                                        {leaveForm.leave_type === "FULL_DAY" ? (
                                            <>
                                                <div style={{ display: "flex", gap: "16px", marginBottom: "16px" }}>
                                                    <div className={styles.formGroup} style={{ flex: 1, marginBottom: 0 }}>
                                                        <label>Start Date</label>
                                                        <input
                                                            type="date"
                                                            className={styles.input}
                                                            value={leaveForm.start_date}
                                                            required
                                                            min={getLocalDateString()}
                                                            onChange={(e) => {
                                                                const newStart = e.target.value;
                                                                setLeaveForm(p => {
                                                                    const updates = { ...p, start_date: newStart };
                                                                    if (p.end_date < newStart) {
                                                                        updates.end_date = newStart;
                                                                    }
                                                                    return updates;
                                                                });
                                                            }}
                                                        />
                                                    </div>
                                                    <div className={styles.formGroup} style={{ flex: 1, marginBottom: 0 }}>
                                                        <label>End Date</label>
                                                        <input
                                                            type="date"
                                                            className={styles.input}
                                                            value={leaveForm.end_date}
                                                            required
                                                            min={leaveForm.start_date}
                                                            onChange={(e) => setLeaveForm(p => ({ ...p, end_date: e.target.value }))}
                                                        />
                                                    </div>
                                                </div>
                                                <div style={{ fontSize: "12px", color: "#0b56db", fontWeight: 600, marginTop: "-8px", marginBottom: "16px" }}>
                                                    Total Days: {getDaysDiff(leaveForm.start_date, leaveForm.end_date)}
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className={styles.formGroup}>
                                                    <label>Date</label>
                                                    <input
                                                        type="date"
                                                        className={styles.input}
                                                        value={leaveForm.start_date}
                                                        required
                                                        min={getLocalDateString()}
                                                        onChange={(e) => {
                                                            const d = e.target.value;
                                                            setLeaveForm(p => ({ ...p, start_date: d, end_date: d }));
                                                        }}
                                                    />
                                                </div>
                                                {leaveForm.leave_type === "HALF_DAY" && (
                                                    <div className={styles.formGroup}>
                                                        <label>Session</label>
                                                        <select className={styles.selForm} value={leaveForm.half_day_session || ""} onChange={(e) => setLeaveForm(p => ({ ...p, half_day_session: e.target.value }))}>
                                                            <option value="BEFORE_LUNCH">Before Lunch</option>
                                                            <option value="AFTER_LUNCH">After Lunch</option>
                                                        </select>
                                                    </div>
                                                )}
                                            </>
                                        )}

                                        <div className={styles.formGroup}>
                                            <label>Reason</label>
                                            <textarea className={styles.input} style={{ minHeight: 80, resize: "vertical" }} placeholder="Reason for leave…" value={leaveForm.reason} required onChange={(e) => setLeaveForm(p => ({ ...p, reason: e.target.value }))} maxLength={500} />
                                        </div>
                                        <div className={styles.modalFoot}>
                                            <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={() => setShowLeaveModal(false)}>Cancel</button>
                                            <button type="submit" className={`${styles.btn} ${styles.primary}`} disabled={leaveActionLoading}>{leaveActionLoading ? <span className={styles.btnSpinner} /> : "Submit"}</button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        )}

                        {/* Admin: Update leave status modal */}
                        {leaveActionModal && (
                            <div className={styles.overlay} onClick={() => setLeaveActionModal(null)}>
                                <div className={styles.modal} style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
                                    <div className={styles.modalHead}>
                                        <h3>Update Leave Status</h3>
                                        <button className={styles.modalClose} onClick={() => setLeaveActionModal(null)}><ClearIcon size={16} /></button>
                                    </div>
                                    <div className={styles.modalForm}>
                                        <div className={styles.formGroup}>
                                            <label>Admin Note <span style={{ fontWeight: 400, textTransform: "none", color: "#94a3b8" }}>(optional)</span></label>
                                            <textarea
                                                className={styles.input}
                                                style={{ minHeight: 90, resize: "vertical" }}
                                                placeholder="Add a note for the employee…"
                                                value={adminNote}
                                                onChange={(e) => setAdminNote(e.target.value)}
                                                maxLength={500}
                                            />
                                        </div>
                                        <div className={styles.modalFoot}>
                                            <button
                                                type="button"
                                                className={`${styles.btn} ${styles.ghost}`}
                                                disabled={submittingAction !== null}
                                                onClick={() => setLeaveActionModal(null)}
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                type="button"
                                                className={`${styles.btn} ${styles.danger}`}
                                                disabled={submittingAction !== null}
                                                onClick={async () => {
                                                    setSubmittingAction("reject");
                                                    try {
                                                        await rejectLeave(leaveActionModal.id, adminNote.trim() || undefined, leaveCurrentParams);
                                                        setLeaveActionModal(null);
                                                    } finally {
                                                        setSubmittingAction(null);
                                                    }
                                                }}
                                            >
                                                {submittingAction === "reject" ? <span className={styles.btnSpinner} /> : <><XCircle size={13} /> Reject</>}
                                            </button>
                                            <button
                                                type="button"
                                                className={`${styles.btn} ${styles.success}`}
                                                disabled={submittingAction !== null}
                                                onClick={async () => {
                                                    setSubmittingAction("approve");
                                                    try {
                                                        await approveLeave(leaveActionModal.id, adminNote.trim() || undefined, leaveCurrentParams);
                                                        setLeaveActionModal(null);
                                                    } finally {
                                                        setSubmittingAction(null);
                                                    }
                                                }}
                                            >
                                                {submittingAction === "approve" ? <span className={styles.btnSpinner} /> : <><CheckCircle size={13} /> Approve</>}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === "salary" && (canManageSalary || canViewSalary) && (
                    <div className={styles.salSection}>
                        {canManageSalary && (selectedUser?.value && selectedUser.value.startsWith("role:")) ? (
                            <div className={styles.hint}>Role selection is not supported for salary.</div>
                        ) : (
                            <>
                                {canManageSalary && selectedUser && selectedUser.value !== "all" && (
                                    <div className={styles.calcCard}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                            <Calendar size={16} color="#0b56db" />
                                            <h4 style={{ margin: 0 }}>Salary Period</h4>
                                        </div>
                                        <div className={styles.calcRow}>
                                            <div className={styles.filterGroup}>
                                                <label>Month</label>
                                                <select className={styles.sel} value={calcMonth} onChange={(e) => setCalcMonth(+e.target.value)}>
                                                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                                </select>
                                            </div>
                                            <div className={styles.filterGroup}>
                                                <label>Year</label>
                                                <select className={styles.sel} value={calcYear} onChange={(e) => setCalcYear(+e.target.value)}>
                                                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                                </select>
                                            </div>
                                            {calcLoading && <span className={styles.muted} style={{ alignSelf: "flex-end", paddingBottom: 8 }}>Calculating…</span>}
                                        </div>
                                    </div>
                                )}
                                {canManageSalary && (!selectedUser || selectedUser.value === "all") && (
                                    <div className={styles.calcCard}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                                            <Calendar size={16} color="#0b56db" />
                                            <h4 style={{ margin: 0 }}>Salary Period</h4>
                                        </div>
                                        <div className={styles.calcRow}>
                                            <div className={styles.filterGroup}>
                                                <label>Month</label>
                                                <select className={styles.sel} value={calcMonth} onChange={(e) => setCalcMonth(+e.target.value)}>
                                                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                                </select>
                                            </div>
                                            <div className={styles.filterGroup}>
                                                <label>Year</label>
                                                <select className={styles.sel} value={calcYear} onChange={(e) => setCalcYear(+e.target.value)}>
                                                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                                </select>
                                            </div>
                                            {salaryLoading && <span className={styles.muted} style={{ alignSelf: "flex-end", paddingBottom: 8 }}>Loading…</span>}
                                        </div>
                                    </div>
                                )}
                                {!canManageSalary && (
                                    <div className={styles.filterCard} style={{ marginBottom: 20 }}>
                                        <div className={styles.filterRow}>
                                            <div className={styles.filterGroup}>
                                                <label>Month</label>
                                                <select className={styles.sel} value={salFilters.month ?? ""} onChange={(e) => setSalFilters(p => ({ ...p, month: e.target.value ? +e.target.value : null }))}>
                                                    <option value="">Any</option>
                                                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                                </select>
                                            </div>
                                            <div className={styles.filterGroup}>
                                                <label>Year</label>
                                                <select className={styles.sel} value={salFilters.year ?? ""} onChange={(e) => setSalFilters(p => ({ ...p, year: e.target.value ? +e.target.value : null }))}>
                                                    <option value="">Any</option>
                                                    {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                                </select>
                                            </div>
                                            <div className={styles.filterActions}>
                                                <button className={`${styles.btn} ${styles.primary}`} onClick={applySalFilters}><Filter size={13} /> Apply</button>
                                                <button className={`${styles.btn} ${styles.ghost}`} onClick={clearSalFilters}><ClearIcon size={13} /> Clear</button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {salaryLoading ? (
                                    <div className={styles.salarySkeleton}>
                                        <div className={styles.salarySkHead} />
                                        <div className={styles.salarySkGrid}>
                                            {[...Array(10)].map((_, i) => (
                                                <div key={i} className={styles.salarySkItem}>
                                                    <div className={`${styles.skLine} ${styles.skLabel}`} style={{ width: "60%", height: 10 }} />
                                                    <div className={`${styles.skLine} ${styles.skLabel}`} style={{ width: "80%", height: 18 }} />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        {Array.isArray(salaryRecord) ? (
                                            <div className={styles.salCardFlat} style={{ maxWidth: "100%" }}>
                                                <div className={styles.salHeaderFlat} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                                    <div className={styles.salPeriodBlock}>
                                                        <span className={styles.salLabelMuted} style={{ color: "#64748b" }}>HRMS Payroll</span>
                                                        <h3 className={styles.salTitleBig}>All Employee Salaries</h3>
                                                    </div>
                                                    <div className={styles.salAmountBlock}>
                                                        <span className={styles.salLabelMuted} style={{ color: "#64748b" }}>Salary Period</span>
                                                        <span style={{ fontSize: "16px", fontWeight: 700, color: "#0b56db" }}>
                                                            {MONTHS[calcMonth - 1]} {calcYear}
                                                        </span>
                                                    </div>
                                                </div>
                                                <CommonTable
                                                    columns={["Sr.", "Employee", "Working Days", "Days Present", "Hours Worked", "Base Salary", "Gross Total"]}
                                                    loading={salaryLoading}
                                                    emptyMessage="No salary records found for this period"
                                                    rows={salaryRecord.map((s, i) => {
                                                        const u = users.find(u => u.id === s.user_id);
                                                        const name = u ? `${u.first_name} ${u.last_name}` : "Unknown";
                                                        const showOvertime = s.overtime_salary !== undefined && s.overtime_salary !== null && s.overtime_salary > 0;
                                                        return [
                                                            i + 1,
                                                            <span style={{ fontWeight: 600 }}>{name}</span>,
                                                            `${s.total_working_days ?? "—"} days`,
                                                            `${s.days_present ?? "—"} days`,
                                                            s.total_hours_worked != null ? `${s.total_hours_worked} hrs` : "—",
                                                            <strong><DirhamIcon size={12} /> {Number(s.regular_salary || 0).toLocaleString()}</strong>,
                                                            <strong style={{ color: "#0b56db" }}><DirhamIcon size={12} /> {Number(s.total_salary || 0).toLocaleString()}</strong>
                                                        ];
                                                    })}
                                                />
                                            </div>
                                        ) : salaryRecord ? (
                                            <div className={styles.salCardFlat}>
                                                <div className={styles.salHeaderFlat}>
                                                    <div className={styles.salPeriodBlock}>
                                                        <h3 className={styles.salTitleBig}>{MONTHS[(salaryRecord.month ?? 1) - 1]} {salaryRecord.year}</h3>
                                                    </div>
                                                    <div className={styles.salAmountBlock}>
                                                        <div className={styles.salAmountBig}><DirhamIcon size={24} />{Number(salaryRecord.total_salary || 0).toLocaleString()}</div>
                                                    </div>
                                                </div>
                                                <div className={styles.salRowSplit}>
                                                    <div className={styles.salColLeft}>
                                                        <h4 className={styles.salSectionTitle}>Attendance & Hours</h4>
                                                        <table className={styles.salDetailTable}>
                                                            <tbody>
                                                                <tr><td>Working Days</td><td className={styles.txtRight}>{salaryRecord.total_working_days ?? "—"} days</td></tr>
                                                                <tr><td>Days Present</td><td className={styles.txtRight}>{salaryRecord.days_present ?? "—"} days</td></tr>
                                                                {salaryRecord.total_hours_worked !== undefined && salaryRecord.total_hours_worked !== null && (
                                                                    <tr><td>Total Hours Worked</td><td className={styles.txtRight}>{salaryRecord.total_hours_worked} hrs</td></tr>
                                                                )}
                                                                {salaryRecord.standard_hours !== undefined && salaryRecord.standard_hours !== null && (
                                                                    <tr><td>Standard Work Hours</td><td className={styles.txtRight}>{salaryRecord.standard_hours} hrs</td></tr>
                                                                )}
                                                                {salaryRecord.overtime_hours !== undefined && salaryRecord.overtime_hours !== null && salaryRecord.overtime_hours > 0 && (
                                                                    <tr><td>Overtime Hours</td><td className={styles.txtRight} style={{ color: "#10b981", fontWeight: 600 }}>+{salaryRecord.overtime_hours} hrs</td></tr>
                                                                )}
                                                                <tr><td>Leaves Taken</td><td className={styles.txtRight}>{salaryRecord.leaves_taken ?? 0} leaves</td></tr>
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                    <div className={styles.salColRight}>
                                                        <h4 className={styles.salSectionTitle}>Earnings Breakdown</h4>
                                                        <table className={styles.salDetailTable}>
                                                            <tbody>
                                                                {salaryRecord.day_rate !== undefined && salaryRecord.day_rate !== null ? (
                                                                    <tr><td>Daily Billing Rate</td><td className={styles.txtRight}><DirhamIcon />{Number(salaryRecord.day_rate || 0).toLocaleString()}/day</td></tr>
                                                                ) : (
                                                                    <tr><td>Hourly Billing Rate</td><td className={styles.txtRight}><DirhamIcon />{Number(salaryRecord.hourly_rate || 0).toLocaleString()}/hr</td></tr>
                                                                )}
                                                                <tr><td>Base Regular Salary</td><td className={styles.txtRight}><DirhamIcon />{Number(salaryRecord.regular_salary || 0).toLocaleString()}</td></tr>
                                                                {salaryRecord.overtime_salary !== undefined && salaryRecord.overtime_salary !== null && salaryRecord.overtime_salary > 0 && (
                                                                    <tr><td>Overtime Earnings</td><td className={styles.txtRight} style={{ color: "#10b981" }}>+<DirhamIcon />{Number(salaryRecord.overtime_salary).toLocaleString()}</td></tr>
                                                                )}
                                                                <tr className={styles.salTotalRow}><td>Gross Total Earnings</td><td className={styles.txtRight} style={{ color: "#0b56db", fontWeight: 700 }}><DirhamIcon />{Number(salaryRecord.total_salary || 0).toLocaleString()}</td></tr>
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className={styles.muted}>No salary record for this period.</div>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                    </div>
                )}

                {activeTab === "config" && canViewConfig && (
                    <div className={styles.configSection}>
                        {selectedUser?.value && selectedUser.value.startsWith("role:") ? (
                            <div className={styles.hint}>Role selection is not supported for configuration.</div>
                        ) : (!selectedUser || selectedUser.value === "all") ? (
                            <div className={styles.globalConfigContainer}>
                                <div className={styles.configCard} style={{ maxWidth: "100%", marginBottom: "12px" }}>
                                    <div className={styles.configCardHeader} style={{ marginBottom: 0, paddingBottom: "12px" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                                            <div className={styles.configAvatar}>
                                                <Briefcase size={20} />
                                            </div>
                                            <div>
                                                <div className={styles.configName}>All Employee Configurations</div>
                                                <div className={styles.configEmail}>Default and custom payroll configurations for all active employees</div>
                                            </div>
                                        </div>
                                    </div>
                                    <CommonTable
                                        columns={["Sr.", "Employee", "Monthly Salary", "Action"]}
                                        loading={configLoading || usersLoading}
                                        emptyMessage="No employees found"
                                        rows={paginatedEmployees.map((u, i) => {
                                            const c = (Array.isArray(empConfig) ? empConfig : []).find(config => config.user_id === u.id);
                                            const srNo = (configPage - 1) * configItemsPerPage + i + 1;
                                            return [
                                                srNo,
                                                <div key={`u-${u.id}`} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                                    <div className={styles.configAvatar} style={{ width: "30px", height: "30px", fontSize: "12px", margin: 0, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: "50%", background: "#f1f5f9", color: "#475569", fontWeight: 700 }}>
                                                        {u.first_name?.[0]?.toUpperCase() || "E"}
                                                    </div>
                                                    <div style={{ display: "flex", flexDirection: "column" }}>
                                                        <span style={{ fontWeight: 600 }}>{u.first_name} {u.last_name}</span>
                                                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{u.email}</span>
                                                    </div>
                                                </div>,
                                                c ? (
                                                    <strong key={`sal-${u.id}`}>
                                                        <DirhamIcon size={12} /> {Number(c.monthly_salary || 0).toLocaleString()}
                                                    </strong>
                                                ) : (
                                                    <span key={`sal-${u.id}`} style={{ color: "var(--text-muted)", fontStyle: "italic" }}>Not Configured</span>
                                                ),
                                                <button
                                                    key={`act-${u.id}`}
                                                    className={`${styles.btn} ${styles.primary}`}
                                                    style={{ padding: "6px 12px", fontSize: "12px", borderRadius: "6px" }}
                                                    onClick={() => setEditingUserSalary(u)}
                                                >
                                                    Configure Salary
                                                </button>
                                            ];
                                        })}
                                    />
                                    {!configLoading && !usersLoading && users.length > configItemsPerPage && (
                                        <div style={{ marginTop: "16px" }}>
                                            <PagePagination
                                                currentPage={configPage}
                                                totalPages={Math.ceil(users.length / configItemsPerPage)}
                                                itemsPerPage={configItemsPerPage}
                                                totalItems={users.length}
                                                onPageChange={setConfigPage}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className={styles.configCard}>
                                <div className={styles.configCardHeader}>
                                    <div className={styles.configAvatar}>{selectedUser.label?.[0]?.toUpperCase() || "E"}</div>
                                    <div>
                                        <div className={styles.configName}>{selectedUser.label}</div>
                                        <div className={styles.configEmail}>{selectedUser.email}</div>
                                    </div>
                                </div>

                                {configLoading
                                    ? <div className={styles.formSkeleton}>
                                        <div className={styles.formSkField}>
                                            <div className={styles.skLabel} />
                                            <div className={styles.skInput} />
                                        </div>
                                    </div>
                                    : <div className={styles.configGrid} style={{ gridTemplateColumns: "1fr" }}>
                                        <div className={styles.formGroup}>
                                            <label>Monthly Salary (<DirhamIcon size={12} />)</label>
                                            <div className={styles.inputWrap}>
                                                <span className={styles.inputPrefix}><DirhamIcon /></span>
                                                <input type="number" className={`${styles.input} ${styles.inputHasPrefix}`} value={configForm.monthly_salary} placeholder="5000" onChange={(e) => setConfigForm(p => ({ ...p, monthly_salary: e.target.value }))} />
                                            </div>
                                        </div>
                                    </div>
                                }

                                {empConfig && !configLoading && (
                                    <div className={styles.configCurrentGrid} style={{ gridTemplateColumns: "1fr" }}>
                                        <div className={styles.configCurrentItem}>
                                            <span>Current Salary</span>
                                            <strong><DirhamIcon />{Number(empConfig.monthly_salary || 0).toLocaleString()}</strong>
                                        </div>
                                    </div>
                                )}

                                <div className={styles.configActions} style={{ marginTop: "24px" }}>
                                    <button className={`${styles.btn} ${styles.primary}`} onClick={handleConfigSave} disabled={configLoading}>
                                        {configLoading ? <span className={styles.btnSpinner} /> : "Save Config"}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === "calendar" && canViewCalendar && (
                    <div className={`${styles.configSection} ${styles.calendarTabWrapper}`}>
                        <div className={styles.globalSettingsGrid}>

                            {/* Monthly Calendar Config Card */}
                            <div className={styles.configCard} style={{ flex: "1 1 500px", minWidth: "320px" }}>
                                <div className={styles.configCardHeader} style={{ paddingBottom: "12px", borderBottom: "1px solid #f1f5f9", marginBottom: "16px" }}>
                                    <div className={styles.configAvatar}>
                                        <Calendar size={20} color="#0b56db" />
                                    </div>
                                    <div>
                                        <div className={styles.configName}>Monthly Calendar Exceptions</div>
                                        <div className={styles.configEmail}>Set custom working days and holidays for any specific month</div>
                                    </div>
                                </div>

                                <div className={styles.calPickerRow} style={{ display: "flex", gap: "16px", marginBottom: "16px" }}>
                                    <div className={styles.filterGroup} style={{ flex: 1 }}>
                                        <label>Month</label>
                                        <select
                                            className={styles.sel}
                                            value={calMonth}
                                            onChange={(e) => setCalMonth(+e.target.value)}
                                            style={{ width: "100%" }}
                                        >
                                            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.filterGroup} style={{ flex: 1 }}>
                                        <label>Year</label>
                                        <select
                                            className={styles.sel}
                                            value={calYear}
                                            onChange={(e) => setCalYear(+e.target.value)}
                                            style={{ width: "100%" }}
                                        >
                                            {years.map((y) => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                </div>

                                <div style={{ display: "flex", gap: "12px", marginBottom: "16px" }}>
                                    <div style={{
                                        flex: 1,
                                        background: "hsl(142, 60%, 95.5%)",
                                        border: "1px solid hsl(142, 50%, 88%)",
                                        borderRadius: "8px",
                                        padding: "10px 12px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between"
                                    }}>
                                        <span style={{ fontSize: "13px", fontWeight: 600, color: "#15803d" }}>Working Days</span>
                                        <strong style={{ fontSize: "16px", fontWeight: 800, color: "#15803d" }}>{monthStats.working}</strong>
                                    </div>
                                    <div style={{
                                        flex: 1,
                                        background: "hsl(0, 80%, 96.5%)",
                                        border: "1px solid hsl(0, 70%, 90%)",
                                        borderRadius: "8px",
                                        padding: "10px 12px",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between"
                                    }}>
                                        <span style={{ fontSize: "13px", fontWeight: 600, color: "#b91c1c" }}>Non-Working Days</span>
                                        <strong style={{ fontSize: "16px", fontWeight: 800, color: "#b91c1c" }}>{monthStats.nonWorking}</strong>
                                    </div>
                                </div>

                                <div className={styles.calendarGridContainer}>
                                    <div className={styles.calendarGridHeader}>
                                        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((dayName) => (
                                            <div key={dayName} className={styles.gridHeaderCell}>
                                                {dayName}
                                            </div>
                                        ))}
                                    </div>
                                    <div className={styles.calendarGridDays}>
                                        {getCalendarCells.map((cell) => {
                                            const status = getCellStatus(cell);
                                            let statusClass = "";
                                            let badgeText = "";

                                            if (!cell.isCurrentMonth) {
                                                statusClass = styles.cellInactive;
                                            } else {
                                                if (status === "holiday") {
                                                    statusClass = styles.cellHoliday;
                                                    badgeText = "Holiday";
                                                } else if (status === "default-off") {
                                                    statusClass = styles.cellDefaultOff;
                                                    badgeText = "Weekend";
                                                } else {
                                                    statusClass = styles.cellRegular;
                                                }
                                            }

                                            return (
                                                <div
                                                    key={cell.dateStr}
                                                    className={`${styles.calendarDayCell} ${statusClass}`}
                                                    onClick={(cell.isCurrentMonth && !isPastMonth) ? () => setActiveCellEdit({ ...cell, status }) : undefined}
                                                >
                                                    <span className={styles.dayNumber}>{cell.day}</span>
                                                    {badgeText && cell.isCurrentMonth && (
                                                        <span className={styles.cellBadge}>{badgeText}</span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className={styles.configActions} style={{ borderTop: "1px solid #f1f5f9", paddingTop: "16px", marginTop: "16px" }}>
                                    <button
                                        className={`${styles.btn} ${styles.primary}`}
                                        onClick={handleSaveCalendar}
                                        disabled={calLoading || isPastMonth}
                                        style={{ width: "100%" }}
                                    >
                                        {calLoading ? <span className={styles.btnSpinner} /> : isPastMonth ? "Past Month (View Only)" : "Save Monthly Calendar"}
                                    </button>
                                </div>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: "20px", flex: "1 1 350px", maxWidth: "450px", width: "100%" }}>
                                {/* Default Off Days Card */}
                                <div className={styles.configCard} style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                                    <div className={styles.configCardHeader} style={{ paddingBottom: "12px", borderBottom: "1px solid #f1f5f9", marginBottom: "16px" }}>
                                        <div className={styles.configAvatar}>
                                            <Clock size={20} color="#0b56db" />
                                        </div>
                                        <div>
                                            <div className={styles.configName}>Weekly Off Days</div>
                                            {monthlyCalendar?.default_off_days && monthlyCalendar.default_off_days.length > 0 ? (
                                                <div className={styles.configEmail} style={{ color: "#0b56db", fontWeight: 600 }}>
                                                    Using override for {MONTHS[calMonth - 1]} {calYear}
                                                </div>
                                            ) : (
                                                <div className={styles.configEmail}>
                                                    Using organization-wide global defaults
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {(() => {
                                        const renderDay = (day) => {
                                            const checked = selectedOffDays.includes(day);
                                            const shortName = day.slice(0, 3);
                                            return (
                                                <button
                                                    key={day}
                                                    type="button"
                                                    className={`${styles.weekdayCircle} ${checked ? styles.checked : ""}`}
                                                    onClick={() => handleToggleOffDay(day)}
                                                    title={day}
                                                    disabled={isPastMonth}
                                                >
                                                    <span className={styles.weekdayLabelText}>{shortName}</span>
                                                    {checked && <span className={styles.checkmark}>✓</span>}
                                                </button>
                                            );
                                        };
                                        return (
                                            <div style={{ display: "flex", flexDirection: "column", gap: "8px", margin: "16px 0" }}>
                                                <div className={styles.weekdayRow}>
                                                    {["Monday", "Tuesday", "Wednesday", "Thursday"].map(renderDay)}
                                                </div>
                                                <div className={styles.weekdayRow}>
                                                    {["Friday", "Saturday", "Sunday"].map(renderDay)}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <div className={styles.configActions} style={{ marginTop: "24px", display: "flex", gap: "10px" }}>
                                        <button
                                            className={`${styles.btn} ${styles.primary}`}
                                            onClick={handleSaveCalendar}
                                            style={{ flex: 1 }}
                                            type="button"
                                            disabled={calLoading || isPastMonth}
                                        >
                                            Set for {MONTHS[calMonth - 1]} {calYear}
                                        </button>
                                        <button
                                            className={`${styles.btn} ${styles.ghost}`}
                                            onClick={() => saveDefaultOffDays(selectedOffDays)}
                                            style={{ flex: 1 }}
                                            type="button"
                                            disabled={calLoading || isPastMonth}
                                        >
                                            Set as Global Default
                                        </button>
                                    </div>
                                </div>

                                {/* Office Location Settings Card - only visible to admin */}
                                {userRole === "admin" && (
                                    <div className={styles.configCard} style={{ marginTop: "10px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-start" }}>
                                        <div className={styles.configCardHeader} style={{ paddingBottom: "12px", borderBottom: "1px solid #f1f5f9", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                                                <div className={styles.configAvatar}>
                                                    <Briefcase size={20} color="#0b56db" />
                                                </div>
                                                <div>
                                                    <div className={styles.configName}>Geofence Settings</div>
                                                    <div className={styles.configEmail}>Set office GPS coordinates and radius for clock-in limits</div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                className={`${styles.btn} ${styles.primary} ${styles.sm}`}
                                                onClick={() => {
                                                    setEditingGeofence({ name: "", radius: 20, latitude: "", longitude: "", map_url: "" });
                                                    setMapsUrl("");
                                                }}
                                                style={{ display: "flex", alignItems: "center", gap: "4px", padding: "6px 12px" }}
                                            >
                                                <PlusCircle size={15} /> Add
                                            </button>
                                        </div>

                                        <div style={{ display: "flex", flexDirection: "column", gap: "10px", maxHeight: "300px", overflowY: "auto", paddingRight: "4px" }}>
                                            {officeLocations.length === 0 ? (
                                                <div style={{ padding: "20px", textAlign: "center", color: "#64748b", fontSize: "14px" }}>
                                                    No geofences configured. Click Add to create one.
                                                </div>
                                            ) : (
                                                officeLocations.map((loc) => (
                                                    <div key={loc.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "#141414", borderRadius: "8px", border: "1px solid #1f1f1f" }}>
                                                        <div>
                                                            <div style={{ fontWeight: 600, color: "#FFFFFF", fontSize: "14px" }}>{loc.name || "Unnamed Location"}</div>
                                                            <div style={{ fontSize: "12px", color: "#A1A1AA", marginTop: "2px" }}>
                                                                Radius: {loc.radius}m | Lat: {parseFloat(loc.latitude).toFixed(5)}, Lon: {parseFloat(loc.longitude).toFixed(5)}
                                                            </div>
                                                            {loc.map_url && (
                                                                <a href={loc.map_url} target="_blank" rel="noopener noreferrer" style={{ fontSize: "11px", color: "#E5B80B", textDecoration: "underline", display: "inline-block", marginTop: "4px" }}>
                                                                    View on Google Maps
                                                                </a>
                                                            )}
                                                        </div>
                                                        <div style={{ display: "flex", gap: "6px" }}>
                                                            <button
                                                                type="button"
                                                                className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                                                                style={{ padding: "6px 10px", fontSize: "12px" }}
                                                                onClick={() => {
                                                                    setEditingGeofence(loc);
                                                                    setMapsUrl(loc.map_url || "");
                                                                }}
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className={`${styles.btn} ${styles.ghost} ${styles.sm}`}
                                                                style={{ padding: "6px 10px", fontSize: "12px", color: "#dc2626" }}
                                                                onClick={() => setDeleteGeofenceTarget(loc)}
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>

                        </div>
                    </div>
                )}
            </div>

            {clockModal && (
                <ClockModal
                    type={clockModal}
                    loading={clockLoading}
                    onClose={() => setClockModal(null)}
                    onConfirm={async (notes) => {
                        const ok = await clockIn(notes);
                        if (ok) {
                            setClockModal(null);
                            fetchToday();
                            fetchMyAttendance(attApplied.month, attApplied.year);
                        }
                    }}
                />
            )}

            {activeCellEdit && (
                <DateConfigModal
                    activeCellEdit={activeCellEdit}
                    onClose={() => setActiveCellEdit(null)}
                    onApply={async (dateStr, newStatus) => {
                        let updatedOn = [...customOnDates];
                        let updatedOff = [...customOffDates];

                        if (newStatus === "holiday") {
                            updatedOn = updatedOn.filter(d => d !== dateStr);
                            if (!updatedOff.includes(dateStr)) {
                                updatedOff = [...updatedOff, dateStr].sort();
                            }
                        } else if (newStatus === "work") {
                            updatedOff = updatedOff.filter(d => d !== dateStr);
                            if (!updatedOn.includes(dateStr)) {
                                updatedOn = [...updatedOn, dateStr].sort();
                            }
                        } else {
                            updatedOn = updatedOn.filter(d => d !== dateStr);
                            updatedOff = updatedOff.filter(d => d !== dateStr);
                        }

                        setCustomOnDates(updatedOn);
                        setCustomOffDates(updatedOff);
                        setActiveCellEdit(null);

                        await saveMonthlyCalendar({
                            year: calYear,
                            month: calMonth,
                            custom_on_dates: updatedOn,
                            custom_off_dates: updatedOff,
                            default_off_days: selectedOffDays,
                        });
                    }}
                    selectedOffDays={selectedOffDays}
                />
            )}

            {editingGeofence && (
                <GeofenceModal
                    geofence={editingGeofence}
                    onClose={() => { setEditingGeofence(null); setMapsUrl(""); }}
                    onSave={handleSaveOfficeLocation}
                    loading={locSaving}
                    mapsUrl={mapsUrl}
                    onParseMapsUrl={handleParseMapsUrl}
                    onGetCurrentLocation={handleGetCurrentLocation}
                    setGeofence={setEditingGeofence}
                />
            )}

            {deleteGeofenceTarget && (
                <DeleteModal
                    title="Delete Office Location"
                    description={
                        <p>Are you sure you want to delete <strong>{deleteGeofenceTarget.name || "this office location"}</strong>? This action cannot be undone.</p>
                    }
                    onClose={() => setDeleteGeofenceTarget(null)}
                    onDelete={handleDeleteGeofence}
                    isLoading={isDeletingGeofence}
                />
            )}

            {editingUserSalary && (
                <ConfigureSalaryModal
                    user={editingUserSalary}
                    currentConfig={(Array.isArray(empConfig) ? empConfig : []).find(c => c.user_id === editingUserSalary.id)}
                    onClose={() => setEditingUserSalary(null)}
                    loading={configLoading}
                    onSave={async (salary) => {
                        const existing = (Array.isArray(empConfig) ? empConfig : []).find(c => c.user_id === editingUserSalary.id);
                        const ok = await saveEmpConfig({
                            user_id: editingUserSalary.id,
                            monthly_salary: +salary,
                            start_time: existing?.start_time || "09:00",
                            end_time: existing?.end_time || "18:00",
                            ot_rate: existing?.ot_rate !== undefined ? +existing.ot_rate : 0,
                            break_time: existing?.break_time !== undefined ? +existing.break_time : 1,
                        });
                        if (ok) {
                            const uId = selectedUser.value === "all" ? undefined : selectedUser.value;
                            fetchEmpConfig(uId);
                            setEditingUserSalary(null);
                        }
                    }}
                />
            )}

        </div>
    );
}

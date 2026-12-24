"use client";
import React, { useEffect, useState, useCallback } from "react";
import { useSelector } from "react-redux";
import styles from "./users.module.scss";
import { useUsers } from "@/hooks/useUsers";
import CommonTable from "@/components/commonTable";
import PagePagination from "@/components/pagePagination";
import DeleteModal from "@/components/deleteModal";
import Dropdown from "@/components/dropdown";
import CommonSearch from "@/components/commonSearch";
import CountrySelect from "@/components/countrySelect";
import { POPULAR_COUNTRIES } from "@/constants/countryCodes";
import UserDetailModal from "./components/UserDetailModal";
import AddCreditModal from "./components/AddCreditModal";
import UpdateStatusModal from "./components/UpdateStatusModal";
import AssignRoleModal from "./components/AssignRoleModal";
import EmailVerifyModal from "./components/EmailVerifyModal";
import PhoneVerifyModal from "./components/PhoneVerifyModal";
import { useHeaderContent } from "@/hooks/useHeaderContent";
import { fetchAllRoles } from "@/api/supabaseRoles";
import PhoneCallLink from "@/components/PhoneCallLink";
import StatusBadge from "./components/StatusBadge";
import EmailStatusBadge from "./components/EmailStatusBadge";
import PhoneStatusBadge from "./components/PhoneStatusBadge";
import { useRouter, useSearchParams } from "next/navigation";
import { fetchUsersFromSupabase, fetchCreditsByUserIds, fetchUserUtmFilterOptions, fetchUserRegionOptions, parseAnyDate } from "@/api/supabaseUsers";
import { groupDataByMonth, maskPhoneNumber } from "@/utils/exportHelpers";
import { getNumberMaskingSetting, isAdminOrSuperAdminRole } from "@/utils/numberMaskingHelper";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { FileSpreadsheet, FileText } from "lucide-react";

const DeleteIcon = "/assets/icons/Delete.svg";
const EyeIcon = "/assets/icons/Eye.svg";
const EditIcon = "/assets/icons/Edit.svg";
const PlusIcon = "/assets/icons/plus.svg";
const RoleIcon = "/assets/icons/Edit.svg";
const ActiveUserIcon = "/assets/icons/activeUser.svg";
const InactiveUserIcon = "/assets/icons/InactiveUser.svg";
const TimeIcon = "/assets/icons/time.svg";
const EmailIcon = "/assets/icons/email.svg";
const PhoneIcon = "/assets/icons/phone.svg";

const TABLE_COLS = [
  "Sr No.", 
  "Joined",
  "Name", 
  "Email", 
  "Phone", 
  "Status", 
  "Email Status",
  "Phone Status",
  "Remaining Credits", 
  "Total Credits", 
  "Used Credits", 
  "Current Stage",
  "UTM Source",
  "UTM Medium",
  "UTM Campaign",
  "UTM ID",
  "UTM Term",
  "UTM Content",
  "Actions"
];

export default function UsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlFilter = searchParams ? (searchParams.get("filter") || searchParams.get("credit_utilization") || "") : "";

  const authState = useSelector((state) => state.auth);
  const loggedInUser = authState?.user;
  const loggedInUserRole = (
    loggedInUser?.roles?.name ||
    loggedInUser?.role_name ||
    loggedInUser?.role?.name ||
    (typeof loggedInUser?.role === "string" ? loggedInUser?.role : "") ||
    authState?.allRoles?.[loggedInUser?.role_id] ||
    ""
  ).toLowerCase().trim();

  const {
    users, pagination, loading,
    getUsers, getUserById, deleteUser,
    selectedUser, detailLoading, clearSelectedUser,
    userCredits, creditsLoading, addCredits,
    toggleUserActive, toggleUserEmailVerified, toggleUserPhoneVerified, updateApproval,
    userCreditMap, assignRole,
  } = useUsers();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creditUtilization, setCreditUtilization] = useState(urlFilter);
  const [countryFilter, setCountryFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [regionOptions, setRegionOptions] = useState([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [emailVerifiedFilter, setEmailVerifiedFilter] = useState("");
  const [loginBonus, setLoginBonus] = useState("");
  const [numField, setNumField] = useState("");
  const [numOperator, setNumOperator] = useState("gt");
  const [numValue, setNumValue] = useState("");
  const [utmSource, setUtmSource] = useState("");
  const [utmMedium, setUtmMedium] = useState("");
  const [utmCampaign, setUtmCampaign] = useState("");
  const [utmId, setUtmId] = useState("");
  const [utmTerm, setUtmTerm] = useState("");
  const [utmContent, setUtmContent] = useState("");
  const [utmOptions, setUtmOptions] = useState({
    sources: [],
    mediums: [],
    campaigns: [],
  });
  const [isNumberMasking, setIsNumberMasking] = useState(true);

  useEffect(() => {
    if (urlFilter) {
      setCreditUtilization(urlFilter);
    }
  }, [urlFilter]);

  const [allRoles, setAllRoles] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [creditTarget, setCreditTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [roleTarget, setRoleTarget] = useState(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [emailVerifyTarget, setEmailVerifyTarget] = useState(null);
  const [emailVerifyLoading, setEmailVerifyLoading] = useState(false);
  const [phoneVerifyTarget, setPhoneVerifyTarget] = useState(null);
  const [phoneVerifyLoading, setPhoneVerifyLoading] = useState(false);

  // Check Number Masking setting from dashboard_tabs (Admin/Super Admin always see full numbers)
  useEffect(() => {
    getNumberMaskingSetting(loggedInUserRole)
      .then((maskingEnabled) => {
        setIsNumberMasking(maskingEnabled);
      })
      .catch(() => setIsNumberMasking(true));
  }, [loggedInUserRole]);

  const getTodayDateString = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const todayStr = getTodayDateString();

  const toStandardDate = (val) => {
    if (!val) return "";
    const p = parseAnyDate(val);
    if (!p) return "";
    return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
  };

  const handleStartDateChange = (e) => {
    const raw = e.target.value;
    const stdVal = toStandardDate(raw);
    if (stdVal && stdVal > todayStr) {
      toast.error("Future dates cannot be selected.");
      setStartDate(todayStr);
      return;
    }
    setStartDate(stdVal);
    if (endDate && stdVal && stdVal > endDate) {
      setEndDate(stdVal);
    }
  };

  const handleEndDateChange = (e) => {
    const raw = e.target.value;
    const stdVal = toStandardDate(raw);
    if (stdVal && stdVal > todayStr) {
      toast.error("Future dates cannot be selected.");
      setEndDate(todayStr);
      return;
    }
    if (startDate && stdVal && stdVal < startDate) {
      toast.error("To Date cannot be earlier than From Date.");
      return;
    }
    setEndDate(stdVal);
  };

  const handleExportExcel = async () => {
    const toastId = toast.loading("Preparing Excel export...");
    try {
      const res = await fetchUsersFromSupabase({
        page: 1,
        limit: 50000,
        search: search || undefined,
        country_code: countryFilter || undefined,
        region: regionFilter || undefined,
        start_date: (startDate && endDate) ? startDate : undefined,
        end_date: (startDate && endDate) ? endDate : undefined,
        credit_utilization: creditUtilization || undefined,
        email_verified: emailVerifiedFilter || undefined,
        login_bonus: loginBonus || undefined,
        numeric_field: numField || undefined,
        numeric_operator: numOperator || undefined,
        numeric_value: numValue !== "" ? numValue : (numField ? "0" : undefined),
        utm_source: utmSource || undefined,
        utm_medium: utmMedium || undefined,
        utm_campaign: utmCampaign || undefined,
        utm_id: utmId || undefined,
        utm_term: utmTerm || undefined,
        utm_content: utmContent || undefined,
      });

      const allMatchedUsers = res.data || [];
      if (allMatchedUsers.length === 0) {
        toast.error("No users found to export.", { id: toastId });
        return;
      }

      const ids = allMatchedUsers.map((u) => u.id);
      const creditRows = await fetchCreditsByUserIds(ids);
      const creditsMap = {};
      creditRows.forEach((row) => {
        creditsMap[row.user_id] = {
          available: row.available_credits ?? 0,
          total: row.total_credits ?? 0,
        };
      });

      const groupedMonths = groupDataByMonth(allMatchedUsers, (u) => u.created_at);
      const sheetData = [];
      let overallSrNo = 1;
      const canExportPhone = isAdminOrSuperAdminRole(loggedInUserRole);

      groupedMonths.forEach((group) => {
        // Add Section Header Row for Month Group
        sheetData.push({
          "Sr No.": `--- Month: ${group.name} (${group.items.length} ${group.items.length === 1 ? "User" : "Users"}) ---`,
          "Month": group.name,
          "Joined Date": "",
          "Name": "",
          "Email": "",
          "Phone Number": "",
          "Status": "",
          "Email Status": "",
          "Phone Status": "",
          "Remaining Credits": "",
          "Total Credits": "",
          "Used Credits": "",
          "Current Stage": "",
          "UTM Source": "",
          "UTM Medium": "",
          "UTM Campaign": "",
          "UTM ID": "",
          "UTM Term": "",
          "UTM Content": "",
        });

        group.items.forEach((u) => {
          const credits = creditsMap[u.id] || { available: 0, total: 0 };
          const isUser = u.roles?.name?.toLowerCase().trim() === "user";
          sheetData.push({
            "Sr No.": overallSrNo++,
            "Month": group.name,
            "Joined Date": u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB") : "—",
            "Name": `${u.first_name || ""} ${u.last_name || ""}`.trim() || "—",
            "Email": u.email || "—",
            "Phone Number": canExportPhone ? (u.phone_number || "—") : "—",
            "Status": u.is_active ? "Active" : "Inactive",
            "Email Status": u.is_email_verified ? "Verified" : "Unverified",
            "Phone Status": u.is_phone_verified ? "Verified" : "Unverified",
            "Remaining Credits": isUser ? credits.available : "—",
            "Total Credits": isUser ? credits.total : "—",
            "Used Credits": isUser ? (credits.total - credits.available) : "—",
            "Current Stage": u.current_stage || "—",
            "UTM Source": u.utm_source || "—",
            "UTM Medium": u.utm_medium || "—",
            "UTM Campaign": u.utm_campaign || "—",
            "UTM ID": u.utm_id || "—",
            "UTM Term": u.utm_term || "—",
            "UTM Content": u.utm_content || "—",
          });
        });
      });

      const worksheet = XLSX.utils.json_to_sheet(sheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

      const maxLens = {};
      sheetData.forEach((row) => {
        Object.entries(row).forEach(([col, val]) => {
          const len = String(val).length;
          maxLens[col] = Math.max(maxLens[col] || col.length, len);
        });
      });
      worksheet["!cols"] = Object.keys(maxLens).map((col) => ({ wch: maxLens[col] + 3 }));

      XLSX.writeFile(workbook, "users-export.xlsx");
      toast.success("Excel exported successfully!", { id: toastId });
    } catch (err) {
      console.error("Excel export error:", err);
      toast.error("Failed to export Excel.", { id: toastId });
    }
  };

  const handleExportPDF = async () => {
    const toastId = toast.loading("Preparing PDF export...");
    try {
      const res = await fetchUsersFromSupabase({
        page: 1,
        limit: 50000,
        search: search || undefined,
        country_code: countryFilter || undefined,
        region: regionFilter || undefined,
        start_date: (startDate && endDate) ? startDate : undefined,
        end_date: (startDate && endDate) ? endDate : undefined,
        credit_utilization: creditUtilization || undefined,
        email_verified: emailVerifiedFilter || undefined,
        login_bonus: loginBonus || undefined,
        numeric_field: numField || undefined,
        numeric_operator: numOperator || undefined,
        numeric_value: numValue !== "" ? numValue : (numField ? "0" : undefined),
        utm_source: utmSource || undefined,
        utm_medium: utmMedium || undefined,
        utm_campaign: utmCampaign || undefined,
        utm_id: utmId || undefined,
        utm_term: utmTerm || undefined,
        utm_content: utmContent || undefined,
      });

      const matched = res.data || [];
      if (matched.length === 0) {
        toast.error("No users found to export.", { id: toastId });
        return;
      }

      const ids = matched.map((u) => u.id);
      const creditRows = await fetchCreditsByUserIds(ids);
      const creditsMap = {};
      creditRows.forEach((row) => {
        creditsMap[row.user_id] = {
          available: row.available_credits ?? 0,
          total: row.total_credits ?? 0,
        };
      });

      const groupedMonths = groupDataByMonth(matched, (u) => u.created_at);

      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ orientation: "landscape" });

      // Title
      doc.setFontSize(18);
      doc.setTextColor(30, 58, 138); // #1e3a8a
      doc.text("User Directory Report (Month-Wise)", 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139); // #64748b
      doc.text(`Generated on ${new Date().toLocaleDateString("en-GB")}`, 14, 26);

      const tableHeaders = [
        ["Sr No.", "Month", "Joined Date", "Name", "Email", "Phone", "Status", "Email Status", "Phone Status", "Remaining Credits", "Total Credits", "Used Credits", "Current Stage", "UTM Source", "UTM Medium", "UTM Campaign", "UTM ID", "UTM Term", "UTM Content"]
      ];

      const tableRows = [];
      let overallSrNo = 1;
      const canExportPhone = isAdminOrSuperAdminRole(loggedInUserRole);

      groupedMonths.forEach((group) => {
        // Section Header Row
        tableRows.push([
          {
            content: `Month: ${group.name} (${group.items.length} ${group.items.length === 1 ? "User" : "Users"})`,
            colSpan: 18,
            styles: {
              fillColor: [30, 58, 138],
              textColor: 255,
              fontStyle: "bold",
              fontSize: 10,
              halign: "left"
            }
          }
        ]);

        group.items.forEach((u) => {
          const credits = creditsMap[u.id] || { available: 0, total: 0 };
          const isUser = u.roles?.name?.toLowerCase().trim() === "user";
          tableRows.push([
            overallSrNo++,
            group.name,
            u.created_at ? new Date(u.created_at).toLocaleDateString("en-GB") : "—",
            `${u.first_name || ""} ${u.last_name || ""}`.trim() || "—",
            u.email || "—",
            canExportPhone ? (u.phone_number || "—") : "—",
            u.is_active ? "Active" : "Inactive",
            u.is_email_verified ? "Verified" : "Unverified",
            u.is_phone_verified ? "Verified" : "Unverified",
            isUser ? credits.available : "—",
            isUser ? credits.total : "—",
            isUser ? (credits.total - credits.available) : "—",
            u.current_stage || "—",
            u.utm_source || "—",
            u.utm_medium || "—",
            u.utm_campaign || "—",
            u.utm_id || "—",
            u.utm_term || "—",
            u.utm_content || "—"
          ]);
        });
      });

      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 32,
        theme: "striped",
        headStyles: { fillColor: [30, 58, 138], textColor: 255 },
        styles: { fontSize: 8, cellPadding: 2, overflow: "linebreak" },
        columnStyles: {
          0: { cellWidth: 12 },
          1: { cellWidth: 24 },
          5: { fontStyle: "bold" }
        }
      });

      doc.save("users-directory-report.pdf");
      toast.success("PDF exported successfully!", { id: toastId });
    } catch (err) {
      console.error("PDF export error:", err);
      toast.error("Failed to export PDF.", { id: toastId });
    }
  };

  useHeaderContent(
    () => (
      <CommonSearch
        placeholder="Search by name, email or phone..."
        value={search}
        onChange={(e) => setSearch(e.target.value.trimStart())}
      />
    ),
    [search]
  );

  // load roles, UTM, and Region dropdown options once
  useEffect(() => {
    fetchAllRoles().then(setAllRoles).catch(() => { });
    fetchUserUtmFilterOptions().then(setUtmOptions).catch(() => { });
    fetchUserRegionOptions().then(setRegionOptions).catch(() => { });
  }, []);

  const loadUsers = useCallback(() => {
    // If only one date is entered (partial date range), do not trigger API call
    if ((startDate && !endDate) || (!startDate && endDate)) {
      return;
    }

    const hasBothDates = Boolean(startDate && endDate);

    getUsers({
      page,
      limit: 10,
      search: search || undefined,
      country: countryFilter || undefined,
      country_code: countryFilter || undefined,
      region: regionFilter || undefined,
      start_date: hasBothDates ? startDate : undefined,
      end_date: hasBothDates ? endDate : undefined,
      credit_utilization: creditUtilization || undefined,
      email_verified: emailVerifiedFilter || undefined,
      login_bonus: loginBonus || undefined,
      numeric_field: numField || undefined,
      numeric_operator: numOperator || undefined,
      numeric_value: numValue !== "" ? numValue : (numField ? "0" : undefined),
      utm_source: utmSource || undefined,
      utm_medium: utmMedium || undefined,
      utm_campaign: utmCampaign || undefined,
      utm_id: utmId || undefined,
      utm_term: utmTerm || undefined,
      utm_content: utmContent || undefined,
      sort_by: "created_at",
      sort_order: "desc"
    });
  }, [page, search, countryFilter, regionFilter, startDate, endDate, creditUtilization, emailVerifiedFilter, loginBonus, numField, numOperator, numValue, utmSource, utmMedium, utmCampaign, utmId, utmTerm, utmContent, getUsers]);

  // Reset to page 1 when any filter changes (except page itself)
  useEffect(() => {
    // Do not reset page if only one date is partially entered
    if ((startDate && !endDate) || (!startDate && endDate)) {
      return;
    }
    setPage(1);
  }, [search, countryFilter, regionFilter, startDate, endDate, creditUtilization, emailVerifiedFilter, loginBonus, numField, numOperator, numValue, utmSource, utmMedium, utmCampaign, utmId, utmTerm, utmContent]);

  // Debounced loadUsers whenever page or filter values change
  useEffect(() => {
    // If only one date is partially entered, wait until both are selected before firing API call
    if ((startDate && !endDate) || (!startDate && endDate)) {
      return;
    }
    const timer = setTimeout(() => {
      loadUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [loadUsers, startDate, endDate]);

  const handleView = async (id) => {
    await getUserById(id);
    setDetailOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    const ok = await deleteUser(deleteTarget.id);
    setDeleteLoading(false);
    setDeleteTarget(null);
    if (ok) {
      if (users.length === 1 && page > 1) {
        setPage((p) => Math.max(1, p - 1));
      } else {
        loadUsers();
      }
    }
  };

  const handleStatusSubmit = async (newStatus) => {
    if (!statusTarget) return;
    setStatusLoading(true);
    await updateApproval(statusTarget.id, newStatus);
    setStatusLoading(false);
    setStatusTarget(null);
  };

  const handleAction = (key, user) => {
    if (key === "view") handleView(user.id);
    if (key === "update_status") setStatusTarget(user);
    if (key === "history") router.push(`/history?userId=${user.id}`);
    if (key === "add_credits") setCreditTarget(user);
    if (key === "assign_role") setRoleTarget(user);
    if (key === "active_on") toggleUserActive(user.id, false);
    if (key === "active_off") toggleUserActive(user.id, true);
    if (key === "verify_email_on") setEmailVerifyTarget(user);
    if (key === "verify_phone_on") setPhoneVerifyTarget(user);
    if (key === "delete") setDeleteTarget(user);
  };

  const buildActions = (user) => [
    { key: "view", label: "View", icon: EyeIcon },
    { key: "update_status", label: "Update Status", icon: EditIcon },
    // { key: "assign_role", label: "Assign Role", icon: RoleIcon },
    user.roles?.name?.toLowerCase().trim() === "user" && { key: "history", label: "History", icon: TimeIcon },
    user.roles?.name?.toLowerCase().trim() === "user" && { key: "add_credits", label: "Add Credits", icon: PlusIcon },
    {
      key: user.is_active ? "active_off" : "active_on",
      label: user.is_active ? "Inactive" : "Active",
      icon: user.is_active ? InactiveUserIcon : ActiveUserIcon,
    },
    !user.is_email_verified && {
      key: "verify_email_on",
      label: "Verify Email",
      icon: EmailIcon,
    },
    !user.is_phone_verified && {
      key: "verify_phone_on",
      label: "Verify Mobile Number",
      icon: PhoneIcon,
    },
    { key: "delete", label: "Delete", icon: DeleteIcon, variant: "danger" },
  ].filter(Boolean);

  return (
    <div className={styles.usersPage}>

      <div className={styles.filtersBar}>
        <div className={styles.filtersRow}>
          {/* Country Filter */}
          <label className={styles.filterLabel}>
            Country
            <select
              className={styles.filterSelect}
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
            >
              <option value="">All Countries</option>
              {POPULAR_COUNTRIES.map((c) => (
                <option key={c.label} value={c.dialCode}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          {/* Dynamic Region Filter */}
          <label className={styles.filterLabel}>
            Region
            <select
              className={styles.filterSelect}
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
            >
              <option value="">All Regions</option>
              {regionOptions.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </label>

          {/* Credit Utilization / Dashboard Metric Select */}
          <label className={styles.filterLabel}>
            Credit Utilization / Metric
            <select
              className={styles.filterSelect}
              value={creditUtilization}
              onChange={(e) => setCreditUtilization(e.target.value)}
            >
              <option value="">All Users / Metrics</option>
              <option value="direct">Direct Registrations</option>
              <option value="referral">Referral Registrations</option>
              <option value="utilized">Utilized Credited Users</option>
              <option value="zero_credit">Zero Credit Users</option>
              <option value="exhausted">Exhausted Credit Users</option>
              <option value="newera_popup">Newera Popup Credit Users</option>
              <option value="deposit_credit">Deposit Credit Users</option>
              <option value="lots_fetched">Lots Fetched Credit Users</option>
              <option value="has_available">Has Available Credit (Credit &gt; 0)</option>
              <option value="out_of_credit">Out of Credit (Credit = 0)</option>
              <option value="fully_utilized">Credit Fully Utilized</option>
              <option value="partially_utilized">Partially Utilized Credit</option>
              <option value="unused">Unused Credit (Used = 0)</option>
            </select>
          </label>

          {/* Email Verification Status Select */}
          <label className={styles.filterLabel}>
            Email Verification
            <select
              className={styles.filterSelect}
              value={emailVerifiedFilter}
              onChange={(e) => setEmailVerifiedFilter(e.target.value)}
            >
              <option value="">All Email Status</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
          </label>

          {/* Login Bonus Select */}
          <label className={styles.filterLabel}>
            Login Bonus Status
            <select
              className={styles.filterSelect}
              value={loginBonus}
              onChange={(e) => setLoginBonus(e.target.value)}
            >
              <option value="">All Users</option>
              <option value="not_started">Login Bonus Not Started</option>
              <option value="in_progress">Login Bonus In Progress</option>
              <option value="fully_used">Login Bonus Fully Used</option>
            </select>
          </label>

          {/* Numeric Comparison - Field Select */}
          <label className={styles.filterLabel}>
            Numeric Filter
            <select
              className={styles.filterSelect}
              value={numField}
              onChange={(e) => {
                const val = e.target.value;
                setNumField(val);
                if (!val) {
                  setNumOperator("gt");
                  setNumValue("");
                } else if (numValue === "") {
                  setNumValue("0");
                }
              }}
            >
              <option value="">All Numeric</option>
              <option value="remaining">Remaining Credit</option>
              <option value="used">Used Credit</option>
              <option value="total">Total Credit</option>
            </select>
          </label>

          {/* Numeric Operator Select (Visible only if Field is selected) */}
          {numField && (
            <label className={styles.filterLabel}>
              Operator
              <select
                className={styles.filterSelect}
                style={{ minWidth: "80px" }}
                value={numOperator}
                onChange={(e) => setNumOperator(e.target.value)}
              >
                <option value="gt">Greater Than</option>
                <option value="gte">Greater Than or Equal</option>
                <option value="lt">Less Than</option>
                <option value="lte">Less Than or Equal</option>
                <option value="eq">Equal To</option>
              </select>
            </label>
          )}

          {/* Numeric Value Input (Visible only if Field is selected) */}
          {numField && (
            <label className={styles.filterLabel}>
              Value
              <input
                type="number"
                className={styles.filterInput}
                placeholder="e.g. 100"
                value={numValue}
                onChange={(e) => setNumValue(e.target.value)}
              />
            </label>
          )}

          {/* UTM Source */}
          <label className={styles.filterLabel}>
            UTM Source
            <select
              className={styles.filterSelect}
              style={{ minWidth: "140px", maxWidth: "180px" }}
              value={utmSource}
              onChange={(e) => setUtmSource(e.target.value)}
            >
              <option value="">All Sources</option>
              {utmOptions.sources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </label>

          {/* UTM Medium */}
          <label className={styles.filterLabel}>
            UTM Medium
            <select
              className={styles.filterSelect}
              style={{ minWidth: "140px", maxWidth: "180px" }}
              value={utmMedium}
              onChange={(e) => setUtmMedium(e.target.value)}
            >
              <option value="">All Mediums</option>
              {utmOptions.mediums.map((med) => (
                <option key={med} value={med}>
                  {med}
                </option>
              ))}
            </select>
          </label>

          {/* UTM Campaign */}
          <label className={styles.filterLabel}>
            UTM Campaign
            <select
              className={styles.filterSelect}
              style={{ minWidth: "150px", maxWidth: "200px" }}
              value={utmCampaign}
              onChange={(e) => setUtmCampaign(e.target.value)}
            >
              <option value="">All Campaigns</option>
              {utmOptions.campaigns.map((camp) => (
                <option key={camp} value={camp}>
                  {camp}
                </option>
              ))}
            </select>
          </label>

          {/* UTM ID */}
          <label className={styles.filterLabel}>
            UTM ID
            <input
              type="text"
              className={styles.filterInput}
              style={{ minWidth: "120px", maxWidth: "150px" }}
              placeholder="e.g. lunarwolf"
              value={utmId}
              onChange={(e) => setUtmId(e.target.value)}
            />
          </label>

          {/* UTM Term */}
          <label className={styles.filterLabel}>
            UTM Term
            <input
              type="text"
              className={styles.filterInput}
              style={{ minWidth: "120px", maxWidth: "150px" }}
              placeholder="e.g. demo"
              value={utmTerm}
              onChange={(e) => setUtmTerm(e.target.value)}
            />
          </label>

          {/* UTM Content */}
          <label className={styles.filterLabel}>
            UTM Content
            <input
              type="text"
              className={styles.filterInput}
              style={{ minWidth: "120px", maxWidth: "150px" }}
              placeholder="e.g. banner"
              value={utmContent}
              onChange={(e) => setUtmContent(e.target.value)}
            />
          </label>
        </div>

        <div className={styles.filtersRowSecondary}>
          {/* Left: Date Filters & Clear Filters */}
          <div className={styles.dateFiltersGroup}>
            <label className={styles.filterLabel}>
              From Date
              <input
                type="date"
                className={styles.filterDateInput}
                value={startDate}
                max={endDate ? (endDate < todayStr ? endDate : todayStr) : todayStr}
                onChange={handleStartDateChange}
              />
            </label>

            <label className={styles.filterLabel}>
              To Date
              <input
                type="date"
                className={styles.filterDateInput}
                value={endDate}
                min={startDate || undefined}
                max={todayStr}
                onChange={handleEndDateChange}
              />
            </label>

            {/* Clear Filters Button */}
            {(countryFilter || regionFilter || creditUtilization || emailVerifiedFilter || loginBonus || numField || numValue !== "" || utmSource || utmMedium || utmCampaign || utmId || utmTerm || utmContent || startDate || endDate) && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => {
                  setCountryFilter("");
                  setRegionFilter("");
                  setCreditUtilization("");
                  setEmailVerifiedFilter("");
                  setLoginBonus("");
                  setNumField("");
                  setNumOperator("gt");
                  setNumValue("");
                  setUtmSource("");
                  setUtmMedium("");
                  setUtmCampaign("");
                  setUtmId("");
                  setUtmTerm("");
                  setUtmContent("");
                  setStartDate("");
                  setEndDate("");
                }}
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Right: Export Action Buttons */}
          <div className={styles.actionButtonsGroup}>
            <button
              type="button"
              className={styles.exportExcelBtn}
              onClick={handleExportExcel}
            >
              <FileSpreadsheet size={15} />
              <span>Export Excel</span>
            </button>
            <button
              type="button"
              className={styles.exportPdfBtn}
              onClick={handleExportPDF}
            >
              <FileText size={15} />
              <span>Export PDF</span>
            </button>
          </div>
        </div>
      </div>

      <div className={styles.tableArea}>
        <CommonTable
          columns={TABLE_COLS}
          loading={loading}
          emptyMessage="No users found"
          emptyDescription="Try adjusting your search."
          rows={users.map((user, idx) => {
            const credits = userCreditMap?.[user.id];
            const isUser = user.roles?.name?.toLowerCase().trim() === "user";
            return [
              (page - 1) * 10 + idx + 1,
              <span key={`j-${user.id}`} style={{ whiteSpace: "nowrap" }}>
                {user.created_at ? new Date(user.created_at).toLocaleDateString("en-GB") : "—"}
              </span>,
              <div className={styles.nameCell} key={user.id}>
                <div className={styles.avatar}>
                  {(user.first_name?.[0] || "U").toUpperCase()}
                </div>
                <span>{user.first_name} {user.last_name}</span>
              </div>,
              <div key={`e-${user.id}`}>
                <span>{user.email || "—"}</span>
              </div>,
              <PhoneCallLink
                key={`p-${user.id}`}
                phoneNumber={user.phone_number}
                mask={isNumberMasking}
              />,
             
              <StatusBadge key={`s-${user.id}`} active={user.is_active} />,
              
              <EmailStatusBadge
                key={`es-${user.id}`}
                verified={user.is_email_verified}
                onVerify={() => setEmailVerifyTarget(user)}
              />,

              <PhoneStatusBadge
                key={`ps-${user.id}`}
                verified={user.is_phone_verified}
                onVerify={() => setPhoneVerifyTarget(user)}
              />,

              // Remaining Credits
              <span key={`c-${user.id}`} className={styles.creditCell}>
                {isUser && credits != null ? credits.available : "—"}
              </span>,

              // Total Credits
              <span key={`ct-${user.id}`} className={`${styles.creditCell} ${styles.creditTotal}`}>
                {isUser && credits != null ? credits.total : "—"}
              </span>,

              // Used Credits
              <span key={`cu-${user.id}`} className={`${styles.creditCell} ${styles.creditUsed}`}>
                {isUser && credits != null ? (credits.total - credits.available) : "—"}
              </span>,

              user.current_stage || "—",
              user.utm_source || "—",
              user.utm_medium || "—",
              user.utm_campaign || "—",
              user.utm_id || "—",
              user.utm_term || "—",
              user.utm_content || "—",

              <Dropdown
                key={`d-${user.id}`}
                actions={buildActions(user)}
                onSelect={(key) => handleAction(key, user)}
              />,
            ];
          })}
        />
      </div>

      <div className={styles.paginationWrapper}>
        {pagination.total > 10 && (
          <PagePagination
            currentPage={page}
            totalPages={pagination.total_pages || Math.ceil(pagination.total / 10)}
            itemsPerPage={10}
            totalItems={pagination.total}
            onPageChange={setPage}
            disabled={loading}
          />
        )}
      </div>

      {detailOpen && (
        <UserDetailModal
          user={selectedUser}
          userCredits={userCredits}
          creditsLoading={creditsLoading}
          maskPhoneNumber={isNumberMasking}
          onClose={() => { setDetailOpen(false); clearSelectedUser(); }}
          loading={detailLoading}
        />
      )}

      {statusTarget && (
        <UpdateStatusModal
          user={statusTarget}
          onClose={() => setStatusTarget(null)}
          onSubmit={handleStatusSubmit}
          isLoading={statusLoading}
        />
      )}

      {deleteTarget && (
        <DeleteModal
          title="Delete User"
          description={
            <p>Are you sure you want to delete <strong>{deleteTarget.first_name} {deleteTarget.last_name}</strong>? This action cannot be undone.</p>
          }
          onClose={() => setDeleteTarget(null)}
          onDelete={handleDeleteConfirm}
          isLoading={deleteLoading}
        />
      )}

      {creditTarget && (
        <AddCreditModal
          user={creditTarget}
          onClose={() => setCreditTarget(null)}
          onSubmit={async (amount, description) => {
            const ok = await addCredits(creditTarget.id, amount, description);
            if (ok) setCreditTarget(null);
            return ok;
          }}
          isLoading={creditsLoading}
        />
      )}

      {emailVerifyTarget && (
        <EmailVerifyModal
          user={emailVerifyTarget}
          isLoading={emailVerifyLoading}
          onClose={() => setEmailVerifyTarget(null)}
          onConfirm={async () => {
            setEmailVerifyLoading(true);
            await toggleUserEmailVerified(emailVerifyTarget.id, !!emailVerifyTarget.is_email_verified);
            setEmailVerifyLoading(false);
            setEmailVerifyTarget(null);
          }}
        />
      )}

      {phoneVerifyTarget && (
        <PhoneVerifyModal
          user={phoneVerifyTarget}
          isLoading={phoneVerifyLoading}
          onClose={() => setPhoneVerifyTarget(null)}
          onConfirm={async () => {
            setPhoneVerifyLoading(true);
            await toggleUserPhoneVerified(phoneVerifyTarget.id, !!phoneVerifyTarget.is_phone_verified);
            setPhoneVerifyLoading(false);
            setPhoneVerifyTarget(null);
          }}
        />
      )}

      {roleTarget && (
        <AssignRoleModal
          user={roleTarget}
          onClose={() => setRoleTarget(null)}
          onSubmit={async (roleId) => {
            setRoleLoading(true);
            const ok = await assignRole(roleTarget.id, roleId);
            setRoleLoading(false);
            if (ok) {
              setRoleTarget(null);
              loadUsers();
            }
          }}
          isLoading={roleLoading}
        />
      )}
    </div>
  );
}

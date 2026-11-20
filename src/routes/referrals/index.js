// src/routes/referrals/index.js
"use client";

import React, { useState, useEffect, useCallback, useMemo, Suspense } from "react";
import { useSelector } from "react-redux";
import { useSearchParams, useRouter } from "next/navigation";
import styles from "./referrals.module.scss";
import { getReferrals, getReferralsFromSupabase } from "@/api/referrals";
import { fetchUsersForSelect } from "@/api/supabaseUsers";
import { supabase } from "@/lib/supabaseClient";
import StyledSelect from "@/components/styledSelect";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PagePagination from "@/components/pagePagination";
import AffiliateCommissionsTab from "./components/AffiliateCommissionsTab";
import AffiliateWithdrawalsTab from "./components/AffiliateWithdrawalsTab";
import AffiliateSlabsTab from "./components/AffiliateSlabsTab";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { groupDataByMonth } from "@/utils/exportHelpers";
import { FileSpreadsheet, FileText } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function ReferralsPage() {
  return (
    <Suspense fallback={<div className={styles.referralsPage}>Loading Affiliate & Referrals...</div>}>
      <ReferralsPageInner />
    </Suspense>
  );
}

function ReferralsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Tab State: 'referrals' | 'commissions' | 'withdrawals' (controlled via sidebar)
  const tabParam = searchParams?.get("tab");
  const activeTab =
    tabParam === "commissions"
      ? "commissions"
      : tabParam === "withdrawals"
      ? "withdrawals"
      : tabParam === "slabs"
      ? "slabs"
      : "referrals";

  // Authentication & Permissions check
  const authState = useSelector((state) => state.auth);
  const reduxPermissions = authState?.permissions;

  const permissions = useMemo(() => {
    if (reduxPermissions) return reduxPermissions;
    if (typeof window === "undefined") return [];
    try {
      return JSON.parse(localStorage.getItem("permissions") || "[]");
    } catch {
      return [];
    }
  }, [reduxPermissions]);

  const userRole = (
    authState?.user?.roles?.name ||
    authState?.allRoles?.[authState?.user?.role_id] ||
    ""
  ).toLowerCase().trim();
  const hasNoRestrictions = userRole === "admin";

  const canViewReferrals = hasNoRestrictions || permissions.includes("referrals_management") || permissions.includes("referrals");

  // Filters & pagination state for User Referrals tab
  const [usersOptions, setUsersOptions] = useState([]);
  const [selectedUserFilter, setSelectedUserFilter] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [referralsError, setReferralsError] = useState("");
  const [referralsPage, setReferralsPage] = useState(1);
  const [expandedUserIds, setExpandedUserIds] = useState([]);
  const [expandedRefereeIds, setExpandedRefereeIds] = useState([]);
  const [nestedReferrals, setNestedReferrals] = useState({});
  const [nestedLoading, setNestedLoading] = useState({});
  const [referrerInfoMap, setReferrerInfoMap] = useState({});

  const handleExportExcel = () => {
    if (referrals.length === 0) {
      toast.error("No referrals to export.");
      return;
    }
    const toastId = toast.loading("Preparing Excel export...");
    try {
      const groupedMonths = groupDataByMonth(
        referrals,
        (ref) => ref.created_at || ref.referred_users?.[0]?.created_at
      );
      const rows = [];
      let overallSrNo = 1;

      groupedMonths.forEach((group) => {
        rows.push({
          "Sr No.": `--- Month: ${group.name} (${group.items.length} ${group.items.length === 1 ? "Referrer" : "Referrers"}) ---`,
          "Month": group.name,
          "User / Referee Name": "",
          "Email Address": "",
          "Contact Number": "",
          "Referral Code": "",
          "Joined Date": "",
          "Subscription Plan": "",
          "Broker Credit & Deposit": "",
          "Referred Count": "",
        });

        group.items.forEach((ref) => {
          rows.push({
            "Sr No.": overallSrNo++,
            "Month": group.name,
            "User / Referee Name": `${ref.first_name || ""} ${ref.last_name || ""}`.trim() || "—",
            "Email Address": ref.email || "—",
            "Contact Number": ref.phone_number || "—",
            "Referral Code": ref.referral_code || "—",
            "Joined Date": "—",
            "Subscription Plan": "—",
            "Broker Credit & Deposit": "—",
            "Referred Count": ref.referred_users ? ref.referred_users.length : 0,
          });

          if (ref.referred_users && ref.referred_users.length > 0) {
            ref.referred_users.forEach((referee, rIdx) => {
              const rawDate = referee.joined_at || referee.created_at;
              const refereeDate = rawDate
                ? new Date(rawDate).toLocaleDateString("en-GB")
                : "—";
              const planInfo = referee.purchased_plan
                ? `${referee.plan_name || "Plan"} (${referee.plan_status || "ACTIVE"})`
                : "Free Tier / No Plan";
              const creditInfo = referee.added_broker_credit
                ? `+${Number(referee.broker_deposit_amount || 0).toFixed(2)} (Credit Added)`
                : "$0.00 (No credit)";
              rows.push({
                "Sr No.": "",
                "Month": group.name,
                "User / Referee Name": `   ${rIdx + 1}. ${`${referee.first_name || ""} ${referee.last_name || ""}`.trim() || "—"}`,
                "Email Address": referee.email || "—",
                "Contact Number": referee.phone_number || "—",
                "Referral Code": "—",
                "Joined Date": refereeDate,
                "Subscription Plan": planInfo,
                "Broker Credit & Deposit": creditInfo,
                "Referred Count": "",
              });
            });
          }
        });
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Referrals_By_Month");

      const timestamp = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(workbook, `Referrals_Report_${timestamp}.xlsx`);

      toast.dismiss(toastId);
      toast.success("Excel export downloaded successfully.");
    } catch (err) {
      console.error("Excel export error:", err);
      toast.dismiss(toastId);
      toast.error("Failed to export Excel. Please try again.");
    }
  };

  const handleExportPDF = async () => {
    if (referrals.length === 0) {
      toast.error("No referrals to export.");
      return;
    }
    const toastId = toast.loading("Generating PDF export...");
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF("l", "mm", "a4");
      const timestamp = new Date().toISOString().slice(0, 10);

      doc.setFontSize(16);
      doc.setTextColor(24, 201, 139);
      doc.text("Referrals & Network Report", 14, 16);

      doc.setFontSize(9);
      doc.setTextColor(140, 140, 140);
      doc.text(`Generated on: ${new Date().toLocaleString()}   |   Total Referrers: ${referrals.length}`, 14, 23);

      const tableRows = [];
      let srNo = 1;

      referrals.forEach((ref) => {
        const refName = `${ref.first_name || ""} ${ref.last_name || ""}`.trim() || "—";
        const count = ref.referred_users ? ref.referred_users.length : 0;

        tableRows.push({
          isReferee: false,
          cells: [
            String(srNo++),
            refName,
            ref.email || "—",
            ref.phone_number || "—",
            ref.referral_code || "—",
            "—",
            "—",
            "—",
            String(count),
          ],
        });

        if (ref.referred_users && ref.referred_users.length > 0) {
          ref.referred_users.forEach((referee, rIdx) => {
            const refereeName = `${referee.first_name || ""} ${referee.last_name || ""}`.trim() || "Unnamed User";
            const rawDate = referee.joined_at || referee.created_at;
            const joinedDate = rawDate
              ? new Date(rawDate).toLocaleDateString("en-GB")
              : "—";
            const planText = referee.purchased_plan
              ? `${referee.plan_name || "Plan"} (${referee.plan_status || "ACTIVE"})`
              : "Free Tier / No Plan";
            const creditText = referee.added_broker_credit
              ? `+${Number(referee.broker_deposit_amount || 0).toFixed(2)}`
              : "$0.00";

            tableRows.push({
              isReferee: true,
              cells: [
                "",
                `   ${rIdx + 1}. ${refereeName}`,
                referee.email || "—",
                referee.phone_number || "—",
                "—",
                joinedDate,
                planText,
                creditText,
                "",
              ],
            });
          });
        }
      });

      autoTable(doc, {
        startY: 28,
        head: [["Sr No.", "Referrer / Referee Name", "Email Address", "Contact Number", "Referral Code", "Joined Date", "Subscription Plan", "Broker Credit", "Ref. Count"]],
        body: tableRows.map((r) => r.cells),
        theme: "plain",
        headStyles: {
          fillColor: [18, 18, 18],
          textColor: [24, 201, 139],
          fontStyle: "bold",
          fontSize: 8.5,
          cellPadding: 3,
        },
        styles: {
          fontSize: 8,
          cellPadding: 2.8,
          textColor: [30, 30, 30],
          overflow: "linebreak",
        },
        columnStyles: {
          0: { cellWidth: 12, halign: "center" },
          1: { cellWidth: 44 },
          2: { cellWidth: 50 },
          3: { cellWidth: 32 },
          4: { cellWidth: 30 },
          5: { cellWidth: 24, halign: "center" },
          6: { cellWidth: 38 },
          7: { cellWidth: 26, halign: "right" },
          8: { cellWidth: 18, halign: "center" },
        },
        didParseCell: (data) => {
          if (data.section === "body") {
            const rowMeta = tableRows[data.row.index];
            if (rowMeta?.isReferee) {
              data.cell.styles.fillColor = [248, 250, 252];
              data.cell.styles.textColor = [71, 85, 105];
              data.cell.styles.fontSize = 7.5;
            } else {
              data.cell.styles.fillColor = [255, 255, 255];
              data.cell.styles.fontStyle = "bold";
              data.cell.styles.textColor = [15, 23, 42];
            }
          }
        },
      });

      const fileName = `Referrals_Report_${timestamp}.pdf`;
      doc.save(fileName);
      toast.dismiss(toastId);
      toast.success("PDF export downloaded successfully.");
    } catch (err) {
      console.error("PDF export error:", err);
      toast.dismiss(toastId);
      toast.error("Failed to export PDF. Please try again.");
    }
  };

  const loadUsersDropdown = useCallback(async () => {
    try {
      const users = await fetchUsersForSelect();
      const options = users.map((u) => {
        const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim();
        const displayLabel = fullName
          ? `${fullName} (${u.email || "No email"})`
          : u.email || "Unnamed User";
        return {
          value: u.id,
          label: displayLabel,
        };
      });
      setUsersOptions(options);
    } catch (err) {
      console.error("Failed to load users for filter dropdown:", err);
    }
  }, []);

  const extractReferees = (raw) => {
    if (Array.isArray(raw)) {
      if (raw.length > 0 && Array.isArray(raw[0]?.referred_users)) {
        return raw[0].referred_users;
      }
      return raw;
    }
    if (raw && typeof raw === "object") {
      if (Array.isArray(raw.referred_users)) return raw.referred_users;
      if (Array.isArray(raw.referrals)) return raw.referrals;
      if (Array.isArray(raw.data)) return raw.data;
      if (Array.isArray(raw.items)) return raw.items;
    }
    return [];
  };

  const checkRefereeReferrers = useCallback(async (refereeList) => {
    if (!Array.isArray(refereeList) || refereeList.length === 0) return;
    const ids = refereeList.map((r) => r.id || r.user_id).filter(Boolean);
    if (ids.length === 0) return;

    try {
      // 1. Fetch which referees have referred other users
      const { data: refRows } = await supabase
        .from("users")
        .select("referred_by_id")
        .in("referred_by_id", ids);

      // 2. Fetch referral_code for referee users
      const { data: codeRows } = await supabase
        .from("users")
        .select("id, referral_code")
        .in("id", ids);

      const codeMap = {};
      (codeRows || []).forEach((u) => {
        if (u.id && u.referral_code) {
          codeMap[u.id] = u.referral_code;
        }
      });

      const counts = {};
      (refRows || []).forEach((row) => {
        const refId = row.referred_by_id;
        if (refId) {
          counts[refId] = (counts[refId] || 0) + 1;
        }
      });

      setReferrerInfoMap((prev) => {
        const updated = { ...prev };
        ids.forEach((id) => {
          updated[id] = {
            isReferrer: Boolean(counts[id]),
            count: counts[id] || 0,
            referral_code: codeMap[id] || prev[id]?.referral_code || "",
          };
        });
        return updated;
      });
    } catch (err) {
      console.warn("Failed to check referee referrer status in Supabase:", err);
    }
  }, []);

  const loadReferralsData = useCallback(async (userId = "") => {
    setReferralsLoading(true);
    setReferralsError("");
    setExpandedUserIds([]);
    setExpandedRefereeIds([]);
    try {
      let data = [];
      try {
        const res = await getReferrals({ user_id: userId || undefined, id: userId || undefined });
        const list = res?.data?.data || res?.data?.referrals || res?.data || res?.referrals || res;
        if (Array.isArray(list)) {
          data = list;
        } else if (list && typeof list === "object") {
          if (Array.isArray(list.referrals)) {
            data = list.referrals;
          } else if (Array.isArray(list.data)) {
            data = list.data;
          } else if (Array.isArray(list.items)) {
            data = list.items;
          } else if (list.user_id || list.id || list.referred_users) {
            // When filtered by user_id, backend returns a single referrer object
            data = [list];
          } else {
            data = [];
          }
        }
      } catch (apiErr) {
        console.warn("Backend referrals API error, falling back to direct Supabase:", apiErr?.message);
        data = await getReferralsFromSupabase(userId || null);
      }

      const cleanData = Array.isArray(data) ? data : [];
      setReferrals(cleanData);
      setReferralsPage(1);

      // Collect all referee IDs from the returned data to check if any of them are referrers
      const allReferees = [];
      cleanData.forEach((u) => {
        if (Array.isArray(u.referred_users)) {
          allReferees.push(...u.referred_users);
        }
      });
      if (allReferees.length > 0) {
        checkRefereeReferrers(allReferees);
      }
    } catch (err) {
      console.error("Failed to fetch referrals:", err);
      setReferralsError(err.message || "Failed to load referrals.");
      toast.error("Failed to load referrals list.");
    } finally {
      setReferralsLoading(false);
    }
  }, [checkRefereeReferrers]);

  useEffect(() => {
    loadUsersDropdown();
  }, [loadUsersDropdown]);

  useEffect(() => {
    if (activeTab === "referrals") {
      loadReferralsData(selectedUserFilter?.value || "");
    }
  }, [selectedUserFilter, activeTab, loadReferralsData]);

  const paginatedReferrals = useMemo(() => {
    const start = (referralsPage - 1) * ITEMS_PER_PAGE;
    return referrals.slice(start, start + ITEMS_PER_PAGE);
  }, [referrals, referralsPage]);

  const isFiltered = Boolean(selectedUserFilter);
  const tableColSpan = 5;

  const toggleExpandRow = async (userId) => {
    const isCurrentlyExpanded = expandedUserIds.includes(userId);
    setExpandedUserIds((prev) =>
      isCurrentlyExpanded ? prev.filter((id) => id !== userId) : [...prev, userId]
    );

    // If collapsing the main row, also collapse open sub-referral rows
    if (isCurrentlyExpanded) {
      setExpandedRefereeIds([]);
    }

    // When opening a main row, also send user_id in payload to ensure latest data is loaded
    if (!isCurrentlyExpanded && userId) {
      try {
        await getReferrals({ user_id: userId, id: userId });
      } catch (err) {
        console.warn("API call on main row expand error:", err?.message);
      }
    }
  };

  const toggleExpandReferee = async (refereeId) => {
    const isCurrentlyExpanded = expandedRefereeIds.includes(refereeId);

    if (isCurrentlyExpanded) {
      setExpandedRefereeIds((prev) => prev.filter((id) => id !== refereeId));
      return;
    }

    setExpandedRefereeIds((prev) => [...prev, refereeId]);

    // Send id in payload when opening referee row
    setNestedLoading((prev) => ({ ...prev, [refereeId]: true }));
    try {
      let data = [];
      try {
        const res = await getReferrals({ user_id: refereeId, id: refereeId });
        const list = res?.data?.data || res?.data?.referrals || res?.data || res?.referrals || res;
        data = extractReferees(list);
      } catch (apiErr) {
        console.warn("Backend referrals API error for referee, fallback to Supabase:", apiErr?.message);
        const sbData = await getReferralsFromSupabase(refereeId);
        data = extractReferees(sbData);
      }

      const cleanNested = Array.isArray(data) ? data : [];
      setNestedReferrals((prev) => ({ ...prev, [refereeId]: cleanNested }));
      checkRefereeReferrers(cleanNested);
    } catch (err) {
      console.error("Failed to load referee referrals:", err);
      toast.error("Failed to load referred users.");
    } finally {
      setNestedLoading((prev) => ({ ...prev, [refereeId]: false }));
    }
  };

  const formatCurrency = (val) => {
    const num = Number(val);
    return isNaN(num)
      ? "0.00"
      : num.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
  };

  const getPlanBadgeClass = (planStatus, purchasedPlan) => {
    const planStatusUpper = String(planStatus || "").toUpperCase().trim();
    const isExpired = [
      "EXPIRE",
      "EXPIRED",
      "INACTIVE",
      "CANCELLED",
      "CANCELED",
      "TERMINATED",
    ].some((st) => planStatusUpper.includes(st));
    const isActive =
      planStatusUpper === "ACTIVE" || (!isExpired && Boolean(purchasedPlan));

    return isExpired
      ? `${styles.planBadge} ${styles.planExpired}`
      : isActive
      ? `${styles.planBadge} ${styles.planActive}`
      : `${styles.planBadge} ${styles.planNone}`;
  };

  // Render Access Denied if user lacks permission
  if (!canViewReferrals) {
    return (
      <div className={styles.accessDenied}>
        <h3>Access Denied</h3>
        <p>You do not have permission to view the Referral Management page.</p>
      </div>
    );
  }

  return (
    <div className={styles.referralsPage}>
      {/* Page Header */}
      <div className={styles.headerSection}>
        <h2>
          {activeTab === "commissions"
            ? "Affiliate Commissions Ledger"
            : activeTab === "withdrawals"
            ? "Affiliate Withdrawal Requests"
            : activeTab === "slabs"
            ? "Affiliate Commission Slabs & Settings"
            : "Affiliate & Referral Management"}
        </h2>
        <p>
          {activeTab === "commissions"
            ? "Track and audit all affiliate commissions generated across user subscriptions and deposits."
            : activeTab === "withdrawals"
            ? "Review, approve on-chain crypto payouts, and manage affiliate withdrawal requests."
            : activeTab === "slabs"
            ? "Configure tier milestones, commission percentage rates, and minimum qualification thresholds."
            : "Manage user referral networks and track referred users."}
        </p>
      </div>

      {/* Tabs navigation row */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "12px", flexWrap: "wrap" }}>
        {[
          { key: "referrals", label: "User Referrals" },
          { key: "commissions", label: "Commissions Ledger" },
          { key: "withdrawals", label: "Withdrawal Requests" },
          { key: "slabs", label: "Commission Slabs" }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => router.push(`/referrals?tab=${t.key}`)}
            style={{
              background: activeTab === t.key ? "#18C98B" : "rgba(255,255,255,0.05)",
              color: activeTab === t.key ? "#040605" : "rgba(255,255,255,0.7)",
              border: activeTab === t.key ? "none" : "1px solid rgba(255,255,255,0.1)",
              borderRadius: "8px",
              padding: "8px 18px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              transition: "all 0.2s ease"
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: User Referrals Tree & List */}
      {activeTab === "referrals" && (
        <div className={styles.tabContentWrap}>
          <div className={styles.filtersBar}>
            <label className={styles.filterLabel}>
              Filter by Referrer
              <div className={styles.selectWrap}>
                <StyledSelect
                  options={usersOptions}
                  value={selectedUserFilter}
                  onChange={(val) => {
                    setSelectedUserFilter(val);
                    setReferralsPage(1);
                    setExpandedUserIds([]);
                    setExpandedRefereeIds([]);
                  }}
                  placeholder="All Users..."
                  isClearable
                  size="small"
                />
              </div>
            </label>
            {selectedUserFilter && (
              <button
                className={styles.clearBtn}
                onClick={() => {
                  setSelectedUserFilter(null);
                  setReferralsPage(1);
                  setExpandedUserIds([]);
                  setExpandedRefereeIds([]);
                }}
              >
                Clear Filter
              </button>
            )}

            {/* Export Action Buttons */}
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

          {referralsError ? (
            <div className={styles.lookupError}>{referralsError}</div>
          ) : (
            <>
              <div className={styles.tableArea}>
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        {isFiltered ? (
                          <>
                            <th>User (Referrer)</th>
                            <th>Email Address</th>
                          </>
                        ) : (
                          <>
                            <th style={{ width: "80px" }}>Sr No.</th>
                            <th>User (Referrer)</th>
                          </>
                        )}
                        <th>Referral Code</th>
                        <th style={{ width: "180px" }}>Referred Count</th>
                        <th style={{ width: "60px" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {referralsLoading ? (
                        <tr>
                          <td colSpan={tableColSpan} className={styles.skeletonTd}>
                            <TableSkeleton rows={8} columns={tableColSpan} />
                          </td>
                        </tr>
                      ) : referrals.length === 0 ? (
                        <tr>
                          <td colSpan={tableColSpan} style={{ textAlign: "center", padding: "48px 16px" }}>
                            <NoDataFound
                              message="No referral records found"
                              description="Try selecting a different user or check back later."
                            />
                          </td>
                        </tr>
                      ) : (
                        paginatedReferrals.map((user, idx) => {
                          const uId = user.user_id || user.id;
                          const hasReferees = Array.isArray(user.referred_users) && user.referred_users.length > 0;
                          const isExpanded = expandedUserIds.includes(uId);
                          const userInitial = (user.first_name?.[0] || user.email?.[0] || "U").toUpperCase();

                          return (
                            <React.Fragment key={uId || idx}>
                              <tr
                                className={`${styles.tableRow} ${hasReferees ? styles.expandableRow : ""} ${
                                  isExpanded ? styles.expandedRowActive : ""
                                }`}
                                onClick={() => hasReferees && toggleExpandRow(uId)}
                              >
                                {isFiltered ? (
                                  <>
                                    <td>
                                      <div className={styles.nameCell}>
                                        <div className={styles.avatar}>{userInitial}</div>
                                        <div className={styles.userInfo}>
                                          <span className={styles.userName}>
                                            {`${user.first_name || ""} ${user.last_name || ""}`.trim() || "Unnamed User"}
                                          </span>
                                        </div>
                                      </div>
                                    </td>
                                    <td>
                                      <span className={styles.userEmailCol}>{user.email || "—"}</span>
                                    </td>
                                  </>
                                ) : (
                                  <>
                                    <td>{(referralsPage - 1) * ITEMS_PER_PAGE + idx + 1}</td>
                                    <td>
                                      <div className={styles.nameCell}>
                                        <div className={styles.avatar}>{userInitial}</div>
                                        <div className={styles.userInfo}>
                                          <span className={styles.userName}>
                                            {`${user.first_name || ""} ${user.last_name || ""}`.trim() || "Unnamed User"}
                                          </span>
                                          {user.email && <span className={styles.userEmail}>{user.email}</span>}
                                        </div>
                                      </div>
                                    </td>
                                  </>
                                )}
                                <td>
                                  <span className={styles.codeBadge}>{user.referral_code || "—"}</span>
                                </td>
                                <td>
                                  <span className={`${styles.countBadge} ${hasReferees ? styles.hasCount : ""}`}>
                                    {user.referred_users ? user.referred_users.length : 0}
                                  </span>
                                </td>
                                <td style={{ textAlign: "right" }}>
                                  {hasReferees && (
                                    <span className={`${styles.chevron} ${isExpanded ? styles.rotate : ""}`}>
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="16"
                                        height="16"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                      >
                                        <polyline points="6 9 12 15 18 9"></polyline>
                                      </svg>
                                    </span>
                                  )}
                                </td>
                              </tr>

                              {hasReferees && isExpanded && (
                                <tr className={styles.expandedSubRow}>
                                  <td colSpan={tableColSpan} className={styles.expandedCell}>
                                    <div className={styles.refereeListContainer}>
                                      <div className={styles.subTableWrapper}>
                                        <table className={styles.subTable}>
                                          <thead>
                                            <tr>
                                              <th>Referee</th>
                                              <th>Plan</th>
                                              <th>Broker Deposit</th>
                                              <th>Joined Date</th>
                                              <th>Referral Code</th>
                                              <th style={{ width: "130px" }}>Referred</th>
                                              <th style={{ width: "36px" }}></th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {user.referred_users.map((referee, rIdx) => (
                                              <RecursiveRefereeRow
                                                key={referee.id || referee.user_id || rIdx}
                                                referee={referee}
                                                rIdx={rIdx}
                                                depth={1}
                                                isLast={rIdx === user.referred_users.length - 1}
                                                expandedRefereeIds={expandedRefereeIds}
                                                nestedReferrals={nestedReferrals}
                                                nestedLoading={nestedLoading}
                                                referrerInfoMap={referrerInfoMap}
                                                toggleExpandReferee={toggleExpandReferee}
                                                getPlanBadgeClass={getPlanBadgeClass}
                                                formatCurrency={formatCurrency}
                                                styles={styles}
                                              />
                                            ))}
                                          </tbody>
                                        </table>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className={styles.paginationWrapper}>
                {!referralsLoading && referrals.length > 0 && (
                  <PagePagination
                    currentPage={referralsPage}
                    totalPages={Math.ceil(referrals.length / ITEMS_PER_PAGE) || 1}
                    itemsPerPage={ITEMS_PER_PAGE}
                    totalItems={referrals.length}
                    onPageChange={setReferralsPage}
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Affiliate Commissions */}
      {activeTab === "commissions" && <AffiliateCommissionsTab />}

      {/* Tab 3: Withdrawal Requests */}
      {activeTab === "withdrawals" && <AffiliateWithdrawalsTab />}

      {/* Tab 4: Commission Slabs */}
      {activeTab === "slabs" && <AffiliateSlabsTab />}
    </div>
  );
}

function RecursiveRefereeRow({
  referee,
  rIdx,
  depth = 1,
  isLast = false,
  expandedRefereeIds,
  nestedReferrals,
  nestedLoading,
  referrerInfoMap,
  toggleExpandReferee,
  getPlanBadgeClass,
  formatCurrency,
  styles,
}) {
  const refId = referee.id || referee.user_id;
  const refereeInitial = (
    referee.first_name?.[0] ||
    referee.email?.[0] ||
    "R"
  ).toUpperCase();
  const rawDate = referee.joined_at || referee.created_at;
  const refereeDate = rawDate
    ? new Date(rawDate).toISOString().split("T")[0]
    : "—";

  const planBadgeClass = getPlanBadgeClass(
    referee.plan_status,
    referee.purchased_plan
  );

  const refCount =
    referee.referred_count ??
    referee.total_referrals ??
    referee.referred_users?.length ??
    referrerInfoMap[refId]?.count ??
    0;

  const referralCode =
    referee.referral_code ||
    referrerInfoMap[refId]?.referral_code ||
    "—";

  const isRefereeReferrer = Boolean(
    referee.is_referrer ||
    referee.is_referral ||
    (referee.referred_count && Number(referee.referred_count) > 0) ||
    (referee.total_referrals && Number(referee.total_referrals) > 0) ||
    (Array.isArray(referee.referred_users) && referee.referred_users.length > 0) ||
    (Array.isArray(referee.referrals) && referee.referrals.length > 0) ||
    referrerInfoMap[refId]?.isReferrer ||
    refCount > 0
  );

  const isSubExpanded = expandedRefereeIds.includes(refId);
  const nestedList = nestedReferrals[refId] || [];
  const isSubLoading = Boolean(nestedLoading[refId]);

  return (
    <React.Fragment key={refId || rIdx}>
      <tr
        className={`${styles.tableRow} ${
          isRefereeReferrer ? styles.subExpandableRow : ""
        } ${isSubExpanded ? styles.subExpandedRowActive : ""}`}
        onClick={() => isRefereeReferrer && toggleExpandReferee(refId)}
      >
        <td>
          <div className={styles.treeCell}>
            <span className={styles.treeBranchConnector} title={`Level ${depth} Referral`}>
              <svg width="16" height="24" viewBox="0 0 16 24" fill="none">
                <path
                  d={isLast ? "M 3 0 L 3 12 Q 3 15 7 15 L 14 15" : "M 3 0 L 3 24 M 3 12 Q 3 15 7 15 L 14 15"}
                  stroke="#18C98B"
                  strokeWidth="1.5"
                  strokeOpacity={depth === 1 ? "0.45" : "0.6"}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <div className={styles.avatarLg}>{refereeInitial}</div>
            <div className={styles.userInfo}>
              <span className={styles.userName}>
                {`${referee.first_name || ""} ${referee.last_name || ""}`.trim() ||
                  "Unnamed User"}
              </span>
              {referee.email && <span className={styles.userEmail}>{referee.email}</span>}
            </div>
          </div>
        </td>
        <td>
          {referee.purchased_plan ? (
            <div style={{ display: "inline-flex", flexDirection: "column", gap: "3px" }}>
              <span className={planBadgeClass}>
                {referee.plan_name || "Plan"}{" "}
                {referee.plan_status ? `• ${referee.plan_status}` : ""}
              </span>
              {referee.plan_purchased_at && (
                <span className={styles.timeSub} style={{ fontSize: "11px", margin: 0 }}>
                  {new Date(referee.plan_purchased_at).toLocaleDateString()}
                </span>
              )}
            </div>
          ) : (
            <span className={`${styles.planBadge} ${styles.planNone}`}>
              Free Tier / No Plan
            </span>
          )}
        </td>
        <td>
          <div className={styles.creditCol}>
            {referee.added_broker_credit ? (
              <>
                <span className={styles.creditAmount}>
                  +${formatCurrency(referee.broker_deposit_amount)}
                </span>
                <span className={styles.creditSub}>Credit Added</span>
              </>
            ) : (
              <span className={styles.creditAmountZero}>
                $0.00 <span className={styles.creditSub}>(No credit)</span>
              </span>
            )}
          </div>
        </td>
        <td>{refereeDate}</td>
        <td>
          <span className={styles.subCodeBadge}>{referralCode}</span>
        </td>
        <td>
          {refCount > 0 ? (
            <span className={styles.referralCountPill}>{refCount}</span>
          ) : (
            <span className={styles.countZero}>0</span>
          )}
        </td>
        <td style={{ textAlign: "right" }}>
          {isRefereeReferrer && (
            <span className={`${styles.chevron} ${isSubExpanded ? styles.rotate : ""}`}>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            </span>
          )}
        </td>
      </tr>

      {isRefereeReferrer && isSubExpanded && (
        <tr className={styles.nestedExpandedRow}>
          <td colSpan={7} className={styles.nestedExpandedCell}>
            <div
              className={styles.nestedRefereeContainer}
              style={{
                marginLeft: `${Math.min(depth * 14, 56)}px`,
                borderLeft: `2.5px solid ${depth % 2 === 0 ? "#18C98B" : "#20DF9A"}`
              }}
            >
              {isSubLoading ? (
                <div className={styles.nestedLoadingWrap}>
                  <TableSkeleton rows={2} columns={6} />
                </div>
              ) : nestedList.length === 0 ? (
                <div className={styles.nestedEmptyWrap}>
                  No referred users found for this user.
                </div>
              ) : (
                <div className={styles.nestedTableWrapper}>
                  <table className={styles.nestedTable}>
                    <thead>
                      <tr>
                        <th>Referee</th>
                        <th>Plan</th>
                        <th>Broker Deposit</th>
                        <th>Joined Date</th>
                        <th>Referral Code</th>
                        <th style={{ width: "130px" }}>Referred</th>
                        <th style={{ width: "36px" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {nestedList.map((childRef, cIdx) => (
                        <RecursiveRefereeRow
                          key={childRef.id || childRef.user_id || cIdx}
                          referee={childRef}
                          rIdx={cIdx}
                          depth={depth + 1}
                          isLast={cIdx === nestedList.length - 1}
                          expandedRefereeIds={expandedRefereeIds}
                          nestedReferrals={nestedReferrals}
                          nestedLoading={nestedLoading}
                          referrerInfoMap={referrerInfoMap}
                          toggleExpandReferee={toggleExpandReferee}
                          getPlanBadgeClass={getPlanBadgeClass}
                          formatCurrency={formatCurrency}
                          styles={styles}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  );
}
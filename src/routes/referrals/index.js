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
            ref.referred_users.forEach((referee) => {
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
                "User / Referee Name": `   - ${`${referee.first_name || ""} ${referee.last_name || ""}`.trim() || "—"}`,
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
          ref.referred_users.forEach((referee) => {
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
                `   - ${refereeName}`,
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

  const loadReferralsData = useCallback(async (userId = "") => {
    setReferralsLoading(true);
    setReferralsError("");
    try {
      let data = [];
      try {
        const res = await getReferrals({ user_id: userId || undefined });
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

      setReferrals(Array.isArray(data) ? data : []);
      setReferralsPage(1);
    } catch (err) {
      console.error("Failed to fetch referrals:", err);
      setReferralsError(err.message || "Failed to load referrals.");
      toast.error("Failed to load referrals list.");
    } finally {
      setReferralsLoading(false);
    }
  }, []);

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

  const toggleExpandRow = (userId) => {
    setExpandedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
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
                        <th style={{ width: "80px" }}>Sr No.</th>
                        <th>User (Referrer)</th>
                        <th>Referral Code</th>
                        <th style={{ width: "180px" }}>Referred Count</th>
                        <th style={{ width: "60px" }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {referralsLoading ? (
                        <tr>
                          <td colSpan={5} className={styles.skeletonTd}>
                            <TableSkeleton rows={8} columns={5} />
                          </td>
                        </tr>
                      ) : referrals.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ textAlign: "center", padding: "48px 16px" }}>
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
                                  <td colSpan={5} className={styles.expandedCell}>
                                    <div className={styles.refereeListContainer}>
                                      <div className={styles.refereeListHeader}>
                                        <h4>Referred Users</h4>
                                        <span>
                                          {user.referred_users.length}{" "}
                                          {user.referred_users.length === 1 ? "referee" : "referees"} registered under this user
                                        </span>
                                      </div>

                                      <div className={styles.subTableWrapper}>
                                        <table className={styles.subTable}>
                                          <thead>
                                            <tr>
                                              <th>Referee Name</th>
                                              <th>Email Address</th>
                                              <th>Subscription Plan</th>
                                              <th>Broker Credit & Deposit</th>
                                              <th>Joined Date</th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {user.referred_users.map((referee, rIdx) => {
                                              const refereeInitial = (
                                                referee.first_name?.[0] ||
                                                referee.email?.[0] ||
                                                "R"
                                              ).toUpperCase();
                                              const rawDate = referee.joined_at || referee.created_at;
                                              const refereeDate = rawDate
                                                ? new Date(rawDate).toISOString().split("T")[0]
                                                : "—";

                                              // Determine subscription plan status badge (Green if ACTIVE, Red if EXPIRED)
                                              const planStatusUpper = String(referee.plan_status || "").toUpperCase().trim();
                                              const isExpired = [
                                                "EXPIRE",
                                                "EXPIRED",
                                                "INACTIVE",
                                                "CANCELLED",
                                                "CANCELED",
                                                "TERMINATED",
                                              ].some((st) => planStatusUpper.includes(st));
                                              const isActive =
                                                planStatusUpper === "ACTIVE" || (!isExpired && Boolean(referee.purchased_plan));

                                              const planBadgeClass = isExpired
                                                ? `${styles.planBadge} ${styles.planExpired}`
                                                : isActive
                                                ? `${styles.planBadge} ${styles.planActive}`
                                                : `${styles.planBadge} ${styles.planNone}`;

                                              const formatCurrency = (val) => {
                                                const num = Number(val);
                                                return isNaN(num)
                                                  ? "0.00"
                                                  : num.toLocaleString("en-US", {
                                                      minimumFractionDigits: 2,
                                                      maximumFractionDigits: 2,
                                                    });
                                              };

                                              return (
                                                <tr key={referee.id || rIdx}>
                                                  <td>
                                                    <div className={styles.nameCell}>
                                                      <div className={styles.avatarLg}>{refereeInitial}</div>
                                                      <span className={styles.userName}>
                                                        {`${referee.first_name || ""} ${referee.last_name || ""}`.trim() ||
                                                          "Unnamed User"}
                                                      </span>
                                                    </div>
                                                  </td>
                                                  <td>{referee.email || "—"}</td>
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
                                                </tr>
                                              );
                                            })}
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

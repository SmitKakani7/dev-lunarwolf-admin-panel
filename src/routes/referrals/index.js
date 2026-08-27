// src/routes/referrals/index.js
"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useSelector } from "react-redux";
import styles from "./referrals.module.scss";
import { getReferrals, getReferralsFromSupabase } from "@/api/referrals";
import { fetchUsersForSelect } from "@/api/supabaseUsers";
import { supabase } from "@/lib/supabaseClient";
import StyledSelect from "@/components/styledSelect";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";
import PagePagination from "@/components/pagePagination";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { groupDataByMonth } from "@/utils/exportHelpers";
import { FileSpreadsheet, FileText } from "lucide-react";

const ITEMS_PER_PAGE = 10;

export default function ReferralsPage() {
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

  const canViewReferrals = hasNoRestrictions || permissions.includes("referrals_management");

  // Filters & pagination state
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
        // Add Section Header Row for Month Group
        rows.push({
          "Sr No.": `--- Month: ${group.name} (${group.items.length} ${group.items.length === 1 ? "Referrer" : "Referrers"}) ---`,
          "Month": group.name,
          "User / Referee Name": "",
          "Email Address": "",
          "Referral Code / Joined Date": "",
          "Referred Count": "",
        });

        group.items.forEach((ref) => {
          // Add Referrer Row
          rows.push({
            "Sr No.": overallSrNo++,
            "Month": group.name,
            "User / Referee Name": `${ref.first_name || ""} ${ref.last_name || ""}`.trim() || "—",
            "Email Address": ref.email || "—",
            "Referral Code / Joined Date": ref.referral_code || "—",
            "Referred Count": ref.referred_users ? ref.referred_users.length : 0,
          });

          // Add Referee Rows nested underneath
          if (ref.referred_users && ref.referred_users.length > 0) {
            ref.referred_users.forEach((referee) => {
              const refereeDate = referee.created_at
                ? new Date(referee.created_at).toLocaleDateString("en-GB")
                : "—";
              rows.push({
                "Sr No.": "",
                "Month": group.name,
                "User / Referee Name": `    - ${`${referee.first_name || ""} ${referee.last_name || ""}`.trim() || "—"}`,
                "Email Address": referee.email || "—",
                "Referral Code / Joined Date": `Joined: ${refereeDate}`,
                "Referred Count": "",
              });
            });
          }
        });
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Referrals");

      // Auto-fit widths
      const maxLens = {};
      rows.forEach((row) => {
        Object.entries(row).forEach(([col, val]) => {
          const len = String(val).length;
          maxLens[col] = Math.max(maxLens[col] || col.length, len);
        });
      });
      worksheet["!cols"] = Object.keys(maxLens).map((col) => ({ wch: maxLens[col] + 3 }));

      XLSX.writeFile(workbook, "referrals-export.xlsx");
      toast.success("Excel exported successfully!", { id: toastId });
    } catch (err) {
      console.error("Referrals Excel export error:", err);
      toast.error("Failed to export Excel.", { id: toastId });
    }
  };

  const handleExportPDF = async () => {
    if (referrals.length === 0) {
      toast.error("No referrals to export.");
      return;
    }
    const toastId = toast.loading("Preparing PDF export...");
    try {
      const groupedMonths = groupDataByMonth(
        referrals,
        (ref) => ref.created_at || ref.referred_users?.[0]?.created_at
      );

      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ orientation: "portrait" });

      // Title
      doc.setFontSize(18);
      doc.setTextColor(30, 58, 138); // #1e3a8a
      doc.text("Referral Activity Report (Month-Wise)", 14, 20);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139); // #64748b
      doc.text(`Generated on ${new Date().toLocaleDateString("en-GB")}`, 14, 26);

      const tableHeaders = [
        ["Sr No.", "Month", "Referrer / Referee Details", "Email Address", "Referral Code", "Count / Status"]
      ];

      const tableRows = [];
      let overallSrNo = 1;

      groupedMonths.forEach((group) => {
        // Add Section Header Row for Month Group
        tableRows.push([
          {
            content: `Month: ${group.name} (${group.items.length} ${group.items.length === 1 ? "Referrer" : "Referrers"})`,
            colSpan: 6,
            styles: {
              fillColor: [30, 58, 138],
              textColor: 255,
              fontStyle: "bold",
              fontSize: 10,
              halign: "left"
            }
          }
        ]);

        group.items.forEach((ref) => {
          // Add referrer row
          tableRows.push([
            { content: overallSrNo++, styles: { fontStyle: "bold" } },
            { content: group.name, styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
            { content: `${ref.first_name || ""} ${ref.last_name || ""}`.trim() || "Unnamed Referrer", styles: { fontStyle: "bold", fillColor: [248, 250, 252] } },
            { content: ref.email || "—", styles: { fillColor: [248, 250, 252] } },
            { content: ref.referral_code || "—", styles: { fillColor: [248, 250, 252], fontStyle: "bold" } },
            { content: `Total Referred: ${ref.referred_users ? ref.referred_users.length : 0}`, styles: { fillColor: [248, 250, 252], fontStyle: "bold" } }
          ]);

          // Add referee rows
          if (ref.referred_users && ref.referred_users.length > 0) {
            ref.referred_users.forEach((referee) => {
              const refereeDate = referee.created_at
                ? new Date(referee.created_at).toLocaleDateString("en-GB")
                : "—";
              tableRows.push([
                "",
                group.name,
                `    - ${`${referee.first_name || ""} ${referee.last_name || ""}`.trim() || "—"}`,
                referee.email || "—",
                "—",
                `Joined: ${refereeDate}`
              ]);
            });
          }
        });
      });

      autoTable(doc, {
        head: tableHeaders,
        body: tableRows,
        startY: 32,
        theme: "grid",
        headStyles: { fillColor: [30, 58, 138], textColor: 255 },
        styles: { fontSize: 9, cellPadding: 3, overflow: "linebreak" }
      });

      doc.save("referrals-activity-report.pdf");
      toast.success("PDF exported successfully!", { id: toastId });
    } catch (err) {
      console.error("Referrals PDF export error:", err);
      toast.error("Failed to export PDF.", { id: toastId });
    }
  };

  const loadUsersDropdown = useCallback(async () => {
    try {
      const data = await fetchUsersForSelect();
      const options = data.map((u) => ({
        value: u.id,
        label: `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "Unnamed User",
        email: u.email,
      }));
      setUsersOptions(options);
    } catch (err) {
      toast.error("Failed to load users list.");
    }
  }, []);

  const loadReferralsData = useCallback(async (userId = "") => {
    setReferralsLoading(true);
    setReferralsError("");
    try {
      let sortedUsers = [];
      try {
        const res = await getReferralsFromSupabase(userId || null);
        sortedUsers = Array.isArray(res) ? res : (res?.referrals || res?.data || []);
      } catch (spErr) {
        console.warn("Supabase fetch failed, trying backend API getReferrals:", spErr.message);
        const res = await getReferrals({ user_id: userId || undefined });
        const data = res.data?.data || res.data?.referrals || res.data || [];
        let rawUsers = Array.isArray(data) ? data : (data ? [data] : []);
        sortedUsers = rawUsers.sort((a, b) => {
          const countA = a.referred_users ? a.referred_users.length : (a.referred_count || 0);
          const countB = b.referred_users ? b.referred_users.length : (b.referred_count || 0);
          return countB - countA;
        });
      }

      setReferrals(Array.isArray(sortedUsers) ? sortedUsers : []);
      setExpandedUserIds([]); // reset expanded rows on filter
      setReferralsPage(1);
    } catch (err) {
      setReferralsError(err.message || "Failed to load referrals.");
    } finally {
      setReferralsLoading(false);
    }
  }, []);

  // Load users on mount
  useEffect(() => {
    if (canViewReferrals) {
      loadUsersDropdown();
    }
  }, [loadUsersDropdown, canViewReferrals]);

  // Reload referrals when filter changes
  useEffect(() => {
    if (canViewReferrals) {
      loadReferralsData(selectedUserFilter?.value || "");
    }
  }, [selectedUserFilter, loadReferralsData, canViewReferrals]);

  const paginatedReferrals = useMemo(() => {
    if (!Array.isArray(referrals)) return [];
    const start = (referralsPage - 1) * ITEMS_PER_PAGE;
    return referrals.slice(start, start + ITEMS_PER_PAGE);
  }, [referrals, referralsPage]);

  // Expand / collapse sub table logic
  const toggleExpandRow = (userId) => {
    setExpandedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  // Render Access Denied if user lacks referrals_management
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
                                          const refereeDate = referee.created_at
                                            ? new Date(referee.created_at).toISOString().split("T")[0]
                                            : "—";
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
            {!referralsLoading && referrals.length > ITEMS_PER_PAGE && (
              <PagePagination
                currentPage={referralsPage}
                totalPages={Math.ceil(referrals.length / ITEMS_PER_PAGE)}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={referrals.length}
                onPageChange={setReferralsPage}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

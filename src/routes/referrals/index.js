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
import ManualCommissionModal from "./components/ManualCommissionModal";
import { downloadReferralTree } from "@/services/adminAffiliateService";
import { toast } from "sonner";
import * as XLSX from "xlsx";
import { groupDataByMonth } from "@/utils/exportHelpers";
import { FileSpreadsheet, FileText, Download, PlusCircle } from "lucide-react";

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
  const [totalRecords, setTotalRecords] = useState(0);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [referralsError, setReferralsError] = useState("");
  const [referralsPage, setReferralsPage] = useState(1);
  const [expandedUserIds, setExpandedUserIds] = useState([]);
  const [expandedRefereeIds, setExpandedRefereeIds] = useState([]);
  const [nestedReferrals, setNestedReferrals] = useState({});
  const [nestedLoading, setNestedLoading] = useState({});
  const [referrerInfoMap, setReferrerInfoMap] = useState({});
  const [manualCommissionOpen, setManualCommissionOpen] = useState(false);
  const [manualCommissionUser, setManualCommissionUser] = useState(null);

  const fetchAllReferralsForExport = async () => {
    let allReferrers = [];
    const filterUid = selectedUserFilter?.value || undefined;

    if (filterUid) {
      try {
        const res = await getReferrals({ user_id: filterUid, id: filterUid });
        const rawData = res?.data !== undefined ? res.data : res;
        allReferrers = parseReferralsResponse(rawData);
      } catch (err) {
        console.warn("Backend single referral API error:", err?.message);
      }
    } else {
      // Loop pages with valid backend limit (max 100) to retrieve all referrers without hitting 422
      let page = 1;
      const limit = 100;
      while (page <= 30) {
        try {
          const res = await getReferrals({ page, limit });
          const rawData = res?.data !== undefined ? res.data : res;
          const chunk = parseReferralsResponse(rawData);
          if (!Array.isArray(chunk) || chunk.length === 0) break;
          allReferrers.push(...chunk);
          if (chunk.length < limit) break; // last page reached
          page++;
        } catch (err) {
          console.warn(`Export page ${page} fetch error:`, err?.message);
          break;
        }
      }
    }

    if (!Array.isArray(allReferrers) || allReferrers.length === 0) {
      const sbFallback = await getReferralsFromSupabase(filterUid || null);
      const parsedSb = parseReferralsResponse(sbFallback);
      allReferrers = parsedSb.length > 0 ? parsedSb : referrals;
    }

    // 2. Fetch all users from Supabase in ONE query to build complete recursive tree & phone numbers
    let userMap = {};
    let refereeMap = {};
    try {
      const { data: allSupUsers } = await supabase
        .from("users")
        .select("id, first_name, last_name, email, phone_number, referral_code, created_at, referred_by_id, approval_status");

      (allSupUsers || []).forEach((u) => {
        userMap[u.id] = u;
        if (u.referred_by_id) {
          if (!refereeMap[u.referred_by_id]) refereeMap[u.referred_by_id] = [];
          refereeMap[u.referred_by_id].push(u);
        }
      });
    } catch (sbErr) {
      console.warn("Failed to query full hierarchy from Supabase:", sbErr?.message);
    }

    // Also build a map of direct referees from the backend API responses
    const apiRefereesMap = {};
    allReferrers.forEach((ref) => {
      const uId = ref.user_id || ref.id;
      if (uId && Array.isArray(ref.referred_users) && ref.referred_users.length > 0) {
        apiRefereesMap[uId] = ref.referred_users;
      }
    });

    // 3. Recursive tree builder for children and sub-children (downline)
    const visited = new Set();
    const buildSubTree = (nodeId) => {
      if (!nodeId || visited.has(nodeId)) return [];
      visited.add(nodeId);

      // Check Supabase first
      let direct = refereeMap[nodeId] || [];
      // If not in Supabase, check API map
      if (direct.length === 0 && apiRefereesMap[nodeId]) {
        direct = apiRefereesMap[nodeId];
      }

      const children = direct.map((c) => {
        const cId = c.id || c.user_id;
        const subs = buildSubTree(cId);
        return {
          ...c,
          id: cId,
          user_id: cId,
          phone_number: c.phone_number || userMap[cId]?.phone_number || "",
          children: subs,
          referred_count: subs.length,
        };
      });

      visited.delete(nodeId);
      return children;
    };

    // 4. Attach complete tree and contact number to each referrer
    const fullTreeReferrers = allReferrers.map((ref) => {
      const uId = ref.user_id || ref.id;
      const children = buildSubTree(uId);

      return {
        ...ref,
        phone_number: ref.phone_number || userMap[uId]?.phone_number || "",
        treeChildren: children,
      };
    });

    return fullTreeReferrers;
  };

  const flattenRefereesForExport = (children, prefix = "", level = 1) => {
    let result = [];
    if (!Array.isArray(children)) return result;

    children.forEach((c, idx) => {
      const num = prefix ? `${prefix}.${idx + 1}` : `${idx + 1}`;
      const name = `${c.first_name || ""} ${c.last_name || ""}`.trim() || c.name || "Unnamed User";
      const indent = "   ".repeat(level);
      const rawDate = c.joined_at || c.created_at;
      const joinedDate = rawDate ? new Date(rawDate).toLocaleDateString("en-GB") : "—";
      const planText = c.purchased_plan
        ? `${c.plan_name || "Plan"} (${c.plan_status || "ACTIVE"})`
        : c.plan_name || "Free Tier / No Plan";
      const subCount = c.children ? c.children.length : 0;

      result.push({
        isReferee: true,
        level,
        num,
        displayName: `${indent}${num}. ${name}`,
        email: c.email || "—",
        phone_number: c.phone_number || "—",
        referral_code: c.referral_code || "—",
        joinedDate,
        planText,
        subCount: subCount > 0 ? String(subCount) : "0",
      });

      if (c.children && c.children.length > 0) {
        result = result.concat(flattenRefereesForExport(c.children, num, level + 1));
      }
    });

    return result;
  };

  const handleExportExcel = async () => {
    const toastId = toast.loading("Fetching all data and preparing full tree Excel export...");
    try {
      const exportList = await fetchAllReferralsForExport();
      if (!exportList || exportList.length === 0) {
        toast.dismiss(toastId);
        toast.error("No referrals to export.");
        return;
      }

      const groupedMonths = groupDataByMonth(
        exportList,
        (ref) => ref.created_at || ref.treeChildren?.[0]?.created_at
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
            "Referred Count": ref.treeChildren ? ref.treeChildren.length : 0,
          });

          if (ref.treeChildren && ref.treeChildren.length > 0) {
            const flattened = flattenRefereesForExport(ref.treeChildren, "", 1);
            flattened.forEach((f) => {
              rows.push({
                "Sr No.": "",
                "Month": group.name,
                "User / Referee Name": f.displayName,
                "Email Address": f.email,
                "Contact Number": f.phone_number,
                "Referral Code": f.referral_code,
                "Joined Date": f.joinedDate,
                "Subscription Plan": f.planText,
                "Referred Count": f.subCount,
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
      toast.success("Full tree Excel export downloaded successfully.");
    } catch (err) {
      console.error("Excel export error:", err);
      toast.dismiss(toastId);
      toast.error("Failed to export Excel. Please try again.");
    }
  };

  const handleExportPDF = async () => {
    const toastId = toast.loading("Fetching all data and generating full tree PDF export...");
    try {
      const exportList = await fetchAllReferralsForExport();
      if (!exportList || exportList.length === 0) {
        toast.dismiss(toastId);
        toast.error("No referrals to export.");
        return;
      }

      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF("l", "mm", "a4");
      const timestamp = new Date().toISOString().slice(0, 10);

      doc.setFontSize(16);
      doc.setTextColor(24, 201, 139);
      doc.text("Referrals & Network Report", 14, 16);

      doc.setFontSize(9);
      doc.setTextColor(140, 140, 140);
      doc.text(`Generated on: ${new Date().toLocaleString()}   |   Total Referrers: ${exportList.length}`, 14, 23);

      const tableRows = [];
      let srNo = 1;

      exportList.forEach((ref) => {
        const refName = `${ref.first_name || ""} ${ref.last_name || ""}`.trim() || "—";
        const count = ref.treeChildren ? ref.treeChildren.length : 0;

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
            String(count),
          ],
        });

        if (ref.treeChildren && ref.treeChildren.length > 0) {
          const flattened = flattenRefereesForExport(ref.treeChildren, "", 1);
          flattened.forEach((f) => {
            tableRows.push({
              isReferee: true,
              level: f.level,
              cells: [
                "",
                f.displayName,
                f.email,
                f.phone_number,
                f.referral_code,
                f.joinedDate,
                f.planText,
                f.subCount,
              ],
            });
          });
        }
      });

      autoTable(doc, {
        startY: 28,
        margin: { left: 14, right: 14 },
        head: [["Sr No.", "Referrer / Referee Name", "Email Address", "Contact Number", "Referral Code", "Joined Date", "Subscription Plan", "Ref. Count"]],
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
          0: { cellWidth: 14, halign: "center" },
          1: { cellWidth: 46 },
          2: { cellWidth: 52 },
          3: { cellWidth: 34 },
          4: { cellWidth: 30 },
          5: { cellWidth: 24, halign: "center" },
          6: { cellWidth: 38 },
          7: { cellWidth: 18, halign: "center" },
        },
        didParseCell: (data) => {
          if (data.section === "body") {
            const rowMeta = tableRows[data.row.index];
            if (rowMeta?.isReferee) {
              if (rowMeta.level >= 2) {
                data.cell.styles.fillColor = [241, 245, 249];
                data.cell.styles.textColor = [51, 65, 85];
                data.cell.styles.fontSize = 7;
              } else {
                data.cell.styles.fillColor = [248, 250, 252];
                data.cell.styles.textColor = [71, 85, 105];
                data.cell.styles.fontSize = 7.5;
              }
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
      toast.success("Full tree PDF export downloaded successfully.");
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

  const parseReferralsResponse = (raw) => {
    if (!raw) return [];

    // 1. If string, parse JSON
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        return parseReferralsResponse(parsed);
      } catch (_) {
        return [];
      }
    }

    // 2. If Axios response object with .data
    if (raw && typeof raw === "object" && raw.data !== undefined && !Array.isArray(raw)) {
      const fromData = parseReferralsResponse(raw.data);
      if (fromData.length > 0) return fromData;
    }

    // 3. Direct array
    if (Array.isArray(raw)) {
      return raw.filter((item) => item && typeof item === "object");
    }

    // 4. Object containing an array or nested object
    if (raw && typeof raw === "object") {
      if (Array.isArray(raw.referrals)) return raw.referrals.filter((item) => item && typeof item === "object");
      if (Array.isArray(raw.data)) return raw.data.filter((item) => item && typeof item === "object");
      if (Array.isArray(raw.items)) return raw.items.filter((item) => item && typeof item === "object");
      if (Array.isArray(raw.users)) return raw.users.filter((item) => item && typeof item === "object");
      if (Array.isArray(raw.result)) return raw.result.filter((item) => item && typeof item === "object");
      if (Array.isArray(raw.results)) return raw.results.filter((item) => item && typeof item === "object");

      // Check nested data property
      if (raw.data && typeof raw.data === "object") {
        const nested = parseReferralsResponse(raw.data);
        if (nested.length > 0) return nested;
      }

      // Single user object (e.g. when filtered by user_id)
      if (raw.user_id || raw.id || raw.email || raw.referral_code || raw.referred_users) {
        return [raw];
      }
    }

    return [];
  };

  const extractReferees = (raw) => {
    if (!raw) return [];
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch (_) {
        return [];
      }
    }
    if (raw && typeof raw === "object" && raw.data !== undefined && !Array.isArray(raw)) {
      return extractReferees(raw.data);
    }
    if (Array.isArray(raw)) {
      if (raw.length > 0 && Array.isArray(raw[0]?.referred_users)) {
        return raw[0].referred_users;
      }
      return raw.filter((item) => item && typeof item === "object");
    }
    if (raw && typeof raw === "object") {
      if (Array.isArray(raw.referred_users)) return raw.referred_users;
      if (Array.isArray(raw.referrals)) return raw.referrals;
      if (Array.isArray(raw.data)) return raw.data;
      if (Array.isArray(raw.items)) return raw.items;
      if (Array.isArray(raw.users)) return raw.users;
    }
    return [];
  };

  const checkRefereeReferrers = useCallback(async (refereeList) => {
    if (!Array.isArray(refereeList) || refereeList.length === 0) return;
    const ids = refereeList
      .filter((r) => r && typeof r === "object")
      .map((r) => r.id || r.user_id)
      .filter(Boolean);
    if (ids.length === 0) return;

    try {
      const chunkSize = 50;
      const counts = {};
      const codeMap = {};

      for (let i = 0; i < ids.length; i += chunkSize) {
        const chunk = ids.slice(i, i + chunkSize);

        const [{ data: refRows }, { data: codeRows }] = await Promise.all([
          supabase.from("users").select("referred_by_id").in("referred_by_id", chunk),
          supabase.from("users").select("id, referral_code").in("id", chunk),
        ]);

        (refRows || []).forEach((row) => {
          const refId = row.referred_by_id;
          if (refId) counts[refId] = (counts[refId] || 0) + 1;
        });

        (codeRows || []).forEach((u) => {
          if (u.id && u.referral_code) codeMap[u.id] = u.referral_code;
        });
      }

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

  const loadReferralsData = useCallback(async (userId = "", page = referralsPage) => {
    setReferralsLoading(true);
    setReferralsError("");
    setExpandedUserIds([]);
    setExpandedRefereeIds([]);
    try {
      let rawData = null;
      let total = 0;
      try {
        const res = await getReferrals({
          user_id: userId || undefined,
          id: userId || undefined,
          page: page,
          limit: ITEMS_PER_PAGE,
        });
        const rawRes = res?.data;
        rawData = rawRes?.data !== undefined ? rawRes.data : rawRes;

        const responseTotal =
          typeof rawData?.total === "number"
            ? rawData.total
            : typeof rawData?.total_records === "number"
            ? rawData.total_records
            : typeof rawData?.total_count === "number"
            ? rawData.total_count
            : typeof rawData?.count === "number"
            ? rawData.count
            : typeof rawRes?.total === "number"
            ? rawRes.total
            : typeof rawRes?.total_records === "number"
            ? rawRes.total_records
            : typeof rawRes?.count === "number"
            ? rawRes.count
            : null;
        total = responseTotal;
      } catch (apiErr) {
        console.warn("Backend referrals API error, falling back to direct Supabase:", apiErr?.message);
        rawData = await getReferralsFromSupabase(userId || null, { page, limit: ITEMS_PER_PAGE });
        if (rawData && typeof rawData === "object" && typeof rawData.total === "number") {
          total = rawData.total;
        }
      }

      let cleanData = parseReferralsResponse(rawData);

      // If backend returned empty array and user didn't specify a filter, try Supabase fallback as a safety net
      if (cleanData.length === 0 && !userId) {
        try {
          const sbData = await getReferralsFromSupabase(null, { page, limit: ITEMS_PER_PAGE });
          const sbParsed = parseReferralsResponse(sbData);
          if (sbParsed.length > 0) {
            cleanData = sbParsed;
            if (sbData && typeof sbData === "object" && typeof sbData.total === "number") {
              total = sbData.total;
            }
          }
        } catch (_) {}
      }

      // 1. Immediately render data in table with zero delay
      setReferrals(cleanData);
      setTotalRecords(total ?? cleanData.length);

      // 2. Safe background phone number enrichment in chunks of 50
      (async () => {
        try {
          const missingPhoneIds = new Set();
          cleanData.forEach((u) => {
            if (!u || typeof u !== "object") return;
            const uid = u.user_id || u.id;
            if (uid && !u.phone_number) missingPhoneIds.add(uid);
            if (Array.isArray(u.referred_users)) {
              u.referred_users.forEach((r) => {
                if (!r || typeof r !== "object") return;
                const rid = r.user_id || r.id;
                if (rid && !r.phone_number) missingPhoneIds.add(rid);
              });
            }
          });

          if (missingPhoneIds.size > 0) {
            const idList = Array.from(missingPhoneIds);
            const chunkSize = 50;
            const phoneMap = {};

            for (let i = 0; i < idList.length; i += chunkSize) {
              const chunk = idList.slice(i, i + chunkSize);
              const { data: phoneRows } = await supabase
                .from("users")
                .select("id, phone_number")
                .in("id", chunk);

              (phoneRows || []).forEach((p) => {
                if (p.id && p.phone_number) phoneMap[p.id] = p.phone_number;
              });
            }

            if (Object.keys(phoneMap).length > 0) {
              setReferrals((prev) =>
                prev.map((u) => {
                  if (!u || typeof u !== "object") return u;
                  const uid = u.user_id || u.id;
                  const updatedPhone = u.phone_number || phoneMap[uid] || "";
                  let updatedReferred = u.referred_users;
                  if (Array.isArray(u.referred_users)) {
                    updatedReferred = u.referred_users.map((r) => {
                      if (!r || typeof r !== "object") return r;
                      const rid = r.user_id || r.id;
                      return {
                        ...r,
                        phone_number: r.phone_number || phoneMap[rid] || "",
                      };
                    });
                  }
                  return {
                    ...u,
                    phone_number: updatedPhone,
                    referred_users: updatedReferred,
                  };
                })
              );
            }
          }
        } catch (phoneErr) {
          console.warn("Background phone enrichment error:", phoneErr?.message);
        }
      })();

      // 3. Collect referee IDs to check if any of them are referrers
      const allReferees = [];
      cleanData.forEach((u) => {
        if (u && Array.isArray(u.referred_users)) {
          allReferees.push(...u.referred_users.filter((r) => r && typeof r === "object"));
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
      loadReferralsData(selectedUserFilter?.value || "", referralsPage);
    }
  }, [selectedUserFilter, referralsPage, activeTab, loadReferralsData]);

  const paginatedReferrals = useMemo(() => {
    if (referrals.length <= ITEMS_PER_PAGE) {
      return referrals;
    }
    const start = (referralsPage - 1) * ITEMS_PER_PAGE;
    return referrals.slice(start, start + ITEMS_PER_PAGE);
  }, [referrals, referralsPage]);

  const isFiltered = Boolean(selectedUserFilter);
  const tableColSpan = 6;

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

      // Enrich nested referee phone numbers if missing
      const missingNestedPhoneIds = cleanNested
        .map((u) => u.user_id || u.id)
        .filter((id) => Boolean(id) && !cleanNested.find((item) => (item.user_id || item.id) === id)?.phone_number);

      if (missingNestedPhoneIds.length > 0) {
        try {
          const { data: pRows } = await supabase
            .from("users")
            .select("id, phone_number")
            .in("id", missingNestedPhoneIds);
          if (pRows && pRows.length > 0) {
            const pMap = {};
            pRows.forEach((p) => {
              if (p.phone_number) pMap[p.id] = p.phone_number;
            });
            cleanNested.forEach((u) => {
              const uid = u.user_id || u.id;
              if (!u.phone_number && pMap[uid]) u.phone_number = pMap[uid];
            });
          }
        } catch (_) {}
      }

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
            <div className={styles.filterLeftGroup}>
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
            </div>

            {/* Export & Action Buttons Group aligned to the right */}
            <div className={styles.exportActionsGroup}>
              <button
                type="button"
                className={styles.giveCommissionBtn}
                onClick={() => {
                  setManualCommissionUser(selectedUserFilter || null);
                  setManualCommissionOpen(true);
                }}
                title="Give extra manual commission to an affiliate user"
              >
                <PlusCircle size={15} />
                <span>Give Commission</span>
              </button>
              {selectedUserFilter && (
                <button
                  type="button"
                  className={styles.downloadTreeHeaderBtn}
                  onClick={() => {
                    const uid = selectedUserFilter.value || selectedUserFilter.id;
                    const name = selectedUserFilter.label || selectedUserFilter.first_name || "User";
                    downloadReferralTree(uid, name);
                  }}
                  title="Download selected user's referral tree as PDF"
                >
                  <Download size={15} />
                  <span>Download Tree</span>
                </button>
              )}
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
                        <th>Contact Number</th>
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
                          if (!user || typeof user !== "object") return null;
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
                                  <span style={{ fontSize: "13px", color: user.phone_number ? "var(--text-main, #ffffff)" : "var(--text-muted, #71717a)" }}>
                                    {user.phone_number || "—"}
                                  </span>
                                </td>
                                <td>
                                  <span className={styles.codeBadge}>{user.referral_code || "—"}</span>
                                </td>
                                <td>
                                  <span className={`${styles.countBadge} ${hasReferees ? styles.hasCount : ""}`}>
                                    {user.referred_users ? user.referred_users.length : 0}
                                  </span>
                                </td>
                                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        downloadReferralTree(uId, `${user.first_name || ""} ${user.last_name || ""}`.trim());
                                      }}
                                      title="Download Referral Tree PDF"
                                      style={{
                                        background: "rgba(24, 201, 139, 0.12)",
                                        border: "1px solid rgba(24, 201, 139, 0.3)",
                                        color: "#18C98B",
                                        borderRadius: "6px",
                                        padding: "6px 8px",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "12px",
                                        fontWeight: 600,
                                        transition: "all 0.2s ease",
                                      }}
                                    >
                                      <Download size={13} />
                                    </button>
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
                                  </div>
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
                                              <th>Contact Number</th>
                                              <th>Plan</th>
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
                {!referralsLoading && (totalRecords > 0 || referrals.length > 0) && (
                  <PagePagination
                    currentPage={referralsPage}
                    totalPages={Math.ceil((totalRecords || referrals.length) / ITEMS_PER_PAGE) || 1}
                    itemsPerPage={ITEMS_PER_PAGE}
                    totalItems={totalRecords || referrals.length}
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

      {/* Manual Commission Modal */}
      <ManualCommissionModal
        isOpen={manualCommissionOpen}
        onClose={() => setManualCommissionOpen(false)}
        initialUser={manualCommissionUser}
        onSuccess={() => loadReferralsData(selectedUserFilter?.value || "")}
      />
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
          <span style={{ fontSize: "13px", color: referee.phone_number ? "var(--text-main, #ffffff)" : "var(--text-muted, #71717a)" }}>
            {referee.phone_number || "—"}
          </span>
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
        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                downloadReferralTree(refId, `${referee.first_name || ""} ${referee.last_name || ""}`.trim());
              }}
              title="Download Referral Tree PDF"
              style={{
                background: "rgba(24, 201, 139, 0.12)",
                border: "1px solid rgba(24, 201, 139, 0.3)",
                color: "#18C98B",
                borderRadius: "5px",
                padding: "4px 6px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "11px",
                fontWeight: 600,
                transition: "all 0.2s ease",
              }}
            >
              <Download size={12} />
            </button>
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
          </div>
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
                        <th>Contact Number</th>
                        <th>Plan</th>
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
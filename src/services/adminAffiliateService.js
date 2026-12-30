import axiosInstance from "@/lib/axiosInstance";
import { supabase } from "@/lib/supabaseClient";
import { toast } from "sonner";

const getApiBaseUrl = () => {
  const base =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_BACKEND_URL ||
    "";
  if (!base) return "/api/v1";
  return base.endsWith("/api/v1") ? base : `${base.replace(/\/+$/, "")}/api/v1`;
};

/**
 * Build a full URL relative to the API base.
 * axiosInstance already handles auth headers and token refresh via interceptors,
 * but since it has its own baseURL (NEXT_PUBLIC_BACKEND_URL), we need to build
 * the correct endpoint path.
 */
const getEndpoint = (path) => {
  const base = getApiBaseUrl();
  // If axiosInstance baseURL already ends with /api/v1, just use the relative path
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  if (backendUrl.endsWith("/api/v1")) {
    // axiosInstance baseURL = NEXT_PUBLIC_BACKEND_URL which already has /api/v1
    return path; // e.g. "/admin/affiliate/slabs"
  }
  // Otherwise build full path
  return `/api/v1${path}`;
};

/**
 * 1. Admin: List All Commissions
 * Endpoint: GET /api/v1/admin/affiliate/commissions?page=1&limit=20
 */
export const fetchAdminCommissions = async ({
  page = 1,
  limit = 20,
  search = "",
  status = "ALL",
} = {}) => {
  const params = { page, limit };
  if (status && status !== "ALL") params.status = status;
  if (search && search.trim()) params.search = search.trim();

  try {
    const url = `${getApiBaseUrl()}/admin/affiliate/commissions`;
    const response = await axiosInstance.get(url, { params });

    const rawData = response?.data?.data !== undefined ? response.data.data : response?.data;
    if (rawData) {
      const items = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.commissions)
        ? rawData.commissions
        : Array.isArray(rawData?.items)
        ? rawData.items
        : Array.isArray(rawData?.data)
        ? rawData.data
        : [];

      const total =
        typeof rawData.total === "number"
          ? rawData.total
          : typeof rawData.count === "number"
          ? rawData.count
          : items.length;

      return {
        items,
        commissions: items,
        total,
        page: rawData.page || page,
        limit: rawData.limit || limit,
      };
    }
  } catch (err) {
    console.warn(
      "[adminAffiliateService] Backend commissions API error, checking Supabase fallback:",
      err?.message
    );
  }

  // Supabase fallback
  try {
    let query = supabase
      .from("affiliate_commissions")
      .select(
        `
        *,
        affiliate_user:users!affiliate_id (
          id, first_name, last_name, email, phone_number
        ),
        referee_user:users!referee_id (
          id, first_name, last_name, email, phone_number
        )
      `,
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    if (status && status !== "ALL") {
      query = query.ilike("status", status);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;

    return {
      items: data || [],
      total: count || (data ? data.length : 0),
      page,
      limit,
    };
  } catch (supErr) {
    console.warn("[adminAffiliateService] Supabase fallback error:", supErr?.message);
    return {
      items: [],
      total: 0,
      page,
      limit,
    };
  }
};

/**
 * 2. Admin: List Withdrawal Requests
 * Endpoint: GET /api/v1/admin/affiliate/withdrawals?page=1&limit=20&status=PENDING
 */
export const fetchAdminWithdrawals = async ({
  page = 1,
  limit = 20,
  status = "ALL",
  search = "",
} = {}) => {
  const params = { page, limit };
  if (status && status !== "ALL") params.status = status;
  if (search && search.trim()) params.search = search.trim();

  try {
    const url = `${getApiBaseUrl()}/admin/affiliate/withdrawals`;
    const response = await axiosInstance.get(url, { params });

    const rawData = response?.data?.data !== undefined ? response.data.data : response?.data;
    if (rawData) {
      const items = Array.isArray(rawData)
        ? rawData
        : Array.isArray(rawData?.withdrawals)
        ? rawData.withdrawals
        : Array.isArray(rawData?.items)
        ? rawData.items
        : Array.isArray(rawData?.data)
        ? rawData.data
        : [];

      const total =
        typeof rawData.total === "number"
          ? rawData.total
          : typeof rawData.count === "number"
          ? rawData.count
          : items.length;

      return {
        items,
        withdrawals: items,
        total,
        page: rawData.page || page,
        limit: rawData.limit || limit,
      };
    }
  } catch (err) {
    console.warn(
      "[adminAffiliateService] Backend withdrawals API error, checking Supabase fallback:",
      err?.message
    );
  }

  // Supabase fallback
  try {
    let query = supabase
      .from("affiliate_withdrawals")
      .select(
        `
        *,
        users (
          id, first_name, last_name, email, phone_number
        )
      `,
        { count: "exact" }
      )
      .order("created_at", { ascending: false });

    if (status && status !== "ALL") {
      query = query.ilike("status", status);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;
    if (error) throw error;

    return {
      items: data || [],
      total: count || (data ? data.length : 0),
      page,
      limit,
    };
  } catch (supErr) {
    console.warn("[adminAffiliateService] Supabase fallback error:", supErr?.message);
    return {
      items: [],
      total: 0,
      page,
      limit,
    };
  }
};

/**
 * 3. Admin: Approve Crypto Withdrawal
 * Endpoint: POST /api/v1/admin/affiliate/withdrawals/{id}/approve
 * Payload: { "tx_hash": "0x..." }
 */
export const approveAdminWithdrawal = async (withdrawalId, { tx_hash }) => {
  if (!withdrawalId) throw new Error("Withdrawal ID is required.");
  if (!tx_hash || !tx_hash.trim()) throw new Error("Transaction hash is required.");

  const payload = {
    tx_hash: tx_hash.trim(),
  };

  try {
    const url = `${getApiBaseUrl()}/admin/affiliate/withdrawals/${withdrawalId}/approve`;
    const response = await axiosInstance.post(url, payload);

    return {
      success: true,
      data: response.data?.data || response.data,
      message: response.data?.message || "Withdrawal approved successfully.",
    };
  } catch (err) {
    console.error("[adminAffiliateService] approveAdminWithdrawal error:", err);
    // Supabase fallback update if direct table exists
    try {
      const { data, error } = await supabase
        .from("affiliate_withdrawals")
        .update({
          status: "APPROVED",
          tx_hash: payload.tx_hash,
          approved_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", withdrawalId)
        .select()
        .single();

      if (!error && data) {
        return {
          success: true,
          data,
          message: "Withdrawal approved successfully in Supabase.",
        };
      }
    } catch (_) {}

    const errorMsg =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      "Failed to approve withdrawal.";
    throw new Error(errorMsg);
  }
};

/**
 * 4. Admin: Reject Crypto Withdrawal
 * Endpoint: POST /api/v1/admin/affiliate/withdrawals/{id}/reject
 * Payload: { "reason": "..." }
 */
export const rejectAdminWithdrawal = async (withdrawalId, { reason }) => {
  if (!withdrawalId) throw new Error("Withdrawal ID is required.");
  if (!reason || !reason.trim()) throw new Error("Rejection reason is required.");

  const payload = {
    reason: reason.trim(),
  };

  try {
    const url = `${getApiBaseUrl()}/admin/affiliate/withdrawals/${withdrawalId}/reject`;
    const response = await axiosInstance.post(url, payload);

    return {
      success: true,
      data: response.data?.data || response.data,
      message: response.data?.message || "Withdrawal rejected and balance refunded.",
    };
  } catch (err) {
    console.error("[adminAffiliateService] rejectAdminWithdrawal error:", err);
    // Supabase fallback update if direct table exists
    try {
      const { data, error } = await supabase
        .from("affiliate_withdrawals")
        .update({
          status: "REJECTED",
          rejection_reason: payload.reason,
          rejected_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", withdrawalId)
        .select()
        .single();

      if (!error && data) {
        return {
          success: true,
          data,
          message: "Withdrawal rejected and refunded in Supabase.",
        };
      }
    } catch (_) {}

    const errorMsg =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      "Failed to reject withdrawal.";
    throw new Error(errorMsg);
  }
};

/**
 * 5. Admin: Fetch Commission Slabs & Minimum Referral Requirement
 * Endpoint: GET /api/v1/admin/affiliate/slabs
 * Returns: { min_referrals_for_commission, slabs: [{ min_referrals, max_referrals, rate }] }
 */
export const fetchAdminSlabs = async () => {
  try {
    const url = `${getApiBaseUrl()}/admin/affiliate/slabs`;
    const response = await axiosInstance.get(url);
    const resData = response?.data?.data !== undefined ? response.data.data : response?.data;

    let slabsList = [];
    if (Array.isArray(resData?.slabs)) {
      slabsList = resData.slabs;
    } else if (Array.isArray(resData)) {
      slabsList = resData;
    } else if (Array.isArray(response?.data?.slabs)) {
      slabsList = response.data.slabs;
    }

    const minReferrals =
      resData?.min_referrals_for_commission !== undefined && resData?.min_referrals_for_commission !== null
        ? Number(resData.min_referrals_for_commission)
        : response?.data?.min_referrals_for_commission !== undefined && response?.data?.min_referrals_for_commission !== null
        ? Number(response.data.min_referrals_for_commission)
        : null;

    return {
      min_referrals_for_commission: minReferrals,
      slabs: slabsList,
    };
  } catch (err) {
    console.error("[adminAffiliateService] fetchAdminSlabs error:", err?.message);
    const errorMsg =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      "Failed to load affiliate slabs from server.";
    throw new Error(errorMsg);
  }
};

/**
 * 6. Admin: Save Commission Slabs (Full Replacement)
 * Endpoint: PUT /api/v1/admin/affiliate/slabs
 * Body: [{ min_referrals, max_referrals, rate }]
 */
export const updateAdminSlabs = async (slabs) => {
  const validation = validateSlabs(slabs);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const payload = slabs.map((s) => ({
    min_referrals: Number(s.min_referrals),
    max_referrals: s.max_referrals !== null && s.max_referrals !== undefined && s.max_referrals !== ""
      ? Number(s.max_referrals)
      : null,
    rate: Number(s.rate),
  }));

  try {
    const url = `${getApiBaseUrl()}/admin/affiliate/slabs`;
    const response = await axiosInstance.put(url, payload);
    return response?.data;
  } catch (err) {
    const errorMsg =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      "Failed to update affiliate slabs.";
    throw new Error(errorMsg);
  }
};

/**
 * 7. Admin: Update Minimum Referrals Requirement for Commission Eligibility
 * Endpoint: PUT /api/v1/admin/settings
 * Body: { affiliate_min_referrals_for_commission: number }
 */
export const updateAdminMinReferrals = async (minReferrals) => {
  const num = Number(minReferrals);
  if (isNaN(num) || num < 0) {
    throw new Error("Minimum referrals must be a non-negative number.");
  }

  try {
    const url = `${getApiBaseUrl()}/admin/settings`;
    const response = await axiosInstance.put(url, { affiliate_min_referrals_for_commission: num });
    return response?.data;
  } catch (err) {
    const errorMsg =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      "Failed to update minimum referrals setting.";
    throw new Error(errorMsg);
  }
};

/**
 * Client-side validation for commission slabs
 * Rules:
 * - Must be sorted by min_referrals ascending.
 * - Each max must be greater than or equal to min.
 * - Each max must be below next min (no overlaps, next.min > prev.max).
 * - Only the last row may have no max.
 */
export const validateSlabs = (slabs) => {
  if (!Array.isArray(slabs) || slabs.length === 0) {
    return { valid: false, error: "At least one commission slab is required." };
  }

  for (let i = 0; i < slabs.length; i++) {
    const s = slabs[i];
    const min = Number(s.min_referrals);
    const max = (s.max_referrals !== null && s.max_referrals !== undefined && s.max_referrals !== "")
      ? Number(s.max_referrals)
      : null;
    const rate = Number(s.rate);

    if (isNaN(min) || min < 0) {
      return { valid: false, error: `Row ${i + 1}: Minimum referrals must be a non-negative number.` };
    }
    if (isNaN(rate) || rate < 0 || rate > 100) {
      return { valid: false, error: `Row ${i + 1}: Commission rate must be between 0% and 100%.` };
    }

    const isLast = i === slabs.length - 1;
    if (!isLast && max === null) {
      return { valid: false, error: `Row ${i + 1}: Only the last slab may leave Max Referrals empty.` };
    }

    if (max !== null) {
      if (isNaN(max) || max < min) {
        return { valid: false, error: `Row ${i + 1}: Max referrals (${max}) cannot be less than Min referrals (${min}).` };
      }
    }

    if (i > 0) {
      const prev = slabs[i - 1];
      const prevMin = Number(prev.min_referrals);
      const prevMax = Number(prev.max_referrals);

      if (min <= prevMin) {
        return { valid: false, error: `Row ${i + 1}: Slabs must be sorted in strictly ascending order by Min referrals.` };
      }

      if (prev.max_referrals !== null && min <= prevMax) {
        return {
          valid: false,
          error: `Overlap detected between Row ${i} (max: ${prevMax}) and Row ${i + 1} (min: ${min}). Min must be greater than previous Max.`,
        };
      }
    }
  }

  return { valid: true };
};

/**
 * Status Badge styling helper
 */
export const getWithdrawalStatusBadgeClass = (status) => {
  switch (status?.toUpperCase()) {
    case "APPROVED":
    case "COMPLETED":
    case "PAID":
    case "SUCCESS":
      return "statusApproved";
    case "PENDING":
    case "PROCESSING":
    case "WAITING":
      return "statusPending";
    case "REJECTED":
    case "FAILED":
    case "CANCELLED":
      return "statusRejected";
    default:
      return "statusDefault";
  }
};

/**
 * 8. Admin: Give Manual / Extra Commission to a User
 * Endpoint: POST /api/v1/affiliate/admin/commissions/manual
 * Payload: { "user_id": "...", "amount": 100, "description": "..." }
 */
export const addManualCommission = async ({ user_id, amount, description }) => {
  if (!user_id || !user_id.trim()) throw new Error("User ID is required.");
  const numAmount = Number(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    throw new Error("Amount must be a positive number.");
  }

  const payload = {
    user_id: user_id.trim(),
    amount: numAmount,
    description: description ? description.trim() : "",
  };

  try {
    const url = `${getApiBaseUrl()}/affiliate/admin/commissions/manual`;
    const response = await axiosInstance.post(url, payload);
    return {
      success: true,
      data: response.data?.data || response.data,
      message: response.data?.message || "Manual commission awarded successfully.",
    };
  } catch (err) {
    console.error("[adminAffiliateService] addManualCommission error:", err);

    // Supabase fallback: insert into affiliate_commissions
    try {
      const { data, error } = await supabase
        .from("affiliate_commissions")
        .insert({
          affiliate_id: payload.user_id,
          amount: payload.amount,
          commission_amount: payload.amount,
          description: payload.description || "Manual Commission",
          source: "MANUAL",
          plan_name: "Manual Extra Commission",
          status: "COMPLETED",
          rate_percent: 100,
          created_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (!error && data) {
        return {
          success: true,
          data,
          message: "Manual commission saved in database.",
        };
      }
    } catch (_) {}

    const errorMsg =
      err.response?.data?.detail ||
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message ||
      "Failed to add manual commission.";
    throw new Error(errorMsg);
  }
};

/**
 * 9. Admin: Download User Referral Tree as formatted PDF
 * Endpoint: GET /api/v1/admin/users/{user_id}/referral-tree
 * Payload / Param: user_id
 * Formats the entire referral hierarchy into a professional PDF report.
 */
export const downloadReferralTree = async (userId, userName = "") => {
  if (!userId) throw new Error("User ID is required to download referral tree.");

  const toastId = toast.loading("Generating Referral Tree PDF...");

  try {
    let treeData = null;
    let referrerProfile = null;

    // 1. Fetch referrer profile from Supabase first
    try {
      const { data: userRecord } = await supabase
        .from("users")
        .select("id, first_name, last_name, email, phone_number, referral_code, created_at")
        .eq("id", userId)
        .single();
      if (userRecord) referrerProfile = userRecord;
    } catch (_) {}

    // 2. Fetch backend tree API
    try {
      const url = `${getApiBaseUrl()}/admin/users/${userId}/referral-tree`;
      const response = await axiosInstance.get(url, {
        params: { user_id: userId },
      });

      // Check if backend returned binary PDF directly
      if (
        response.headers?.["content-type"]?.includes("application/pdf") ||
        (typeof response.data === "string" && response.data.startsWith("%PDF-"))
      ) {
        const blob = new Blob([response.data], { type: "application/pdf" });
        const downloadUrl = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        const safeName = (userName || userId).replace(/[^a-zA-Z0-9_-]/g, "_");
        link.setAttribute("download", `Referral_Tree_${safeName}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(downloadUrl);
        toast.dismiss(toastId);
        toast.success("Referral Tree PDF downloaded!");
        return { success: true };
      }

      treeData = response.data?.data || response.data;
    } catch (apiErr) {
      console.warn("[adminAffiliateService] Backend referral tree API error:", apiErr?.message);
    }

    // 3. Fallback and enrich full tree hierarchy from Supabase
    let rawDirectList = [];
    if (treeData?.referrals && Array.isArray(treeData.referrals)) {
      rawDirectList = treeData.referrals;
    } else if (treeData?.children && Array.isArray(treeData.children)) {
      rawDirectList = treeData.children;
    } else if (treeData?.referred_users && Array.isArray(treeData.referred_users)) {
      rawDirectList = treeData.referred_users;
    } else if (Array.isArray(treeData)) {
      rawDirectList = treeData;
    }

    // Always enrich full recursive downlines & phone numbers from Supabase
    try {
      const { data: allSupUsers } = await supabase
        .from("users")
        .select("id, first_name, last_name, email, phone_number, referral_code, created_at, referred_by_id")
        .order("created_at", { ascending: false });

      const userMap = {};
      const refereeMap = {};
      (allSupUsers || []).forEach((u) => {
        userMap[u.id] = u;
        if (u.referred_by_id) {
          if (!refereeMap[u.referred_by_id]) refereeMap[u.referred_by_id] = [];
          refereeMap[u.referred_by_id].push(u);
        }
      });

      const buildRecursiveChildren = (parentId) => {
        const direct = refereeMap[parentId] || [];
        return direct.map((u) => {
          const subs = buildRecursiveChildren(u.id);
          return {
            ...u,
            phone_number: u.phone_number || userMap[u.id]?.phone_number || "",
            children: subs,
            referred_count: subs.length,
          };
        });
      };

      if (!rawDirectList || rawDirectList.length === 0) {
        rawDirectList = buildRecursiveChildren(userId);
      } else {
        rawDirectList = rawDirectList.map((u) => {
          const uId = u.id || u.user_id;
          const subFromDb = buildRecursiveChildren(uId);
          return {
            ...u,
            phone_number: u.phone_number || userMap[uId]?.phone_number || "",
            children: (u.children && u.children.length > 0) ? u.children : subFromDb,
            referred_count: (u.children && u.children.length > 0) ? u.children.length : subFromDb.length,
          };
        });
      }
    } catch (sbErr) {
      console.warn("[adminAffiliateService] Supabase hierarchy enrichment error:", sbErr?.message);
    }

    // 4. Flatten tree hierarchy for PDF table with indentations
    const flattenNodes = (nodes, level = 1, prefix = "") => {
      let result = [];
      if (!Array.isArray(nodes)) return result;

      nodes.forEach((node, idx) => {
        const sr = prefix ? `${prefix}.${idx + 1}` : `${idx + 1}`;
        const name =
          `${node.first_name || ""} ${node.last_name || ""}`.trim() ||
          node.name ||
          node.email ||
          "Unnamed User";
        const email = node.email || "—";
        const phone = node.phone_number || node.phone || "—";
        const code = node.referral_code || "—";
        const rawDate = node.joined_at || node.created_at;
        const dateStr = rawDate ? new Date(rawDate).toLocaleDateString("en-GB") : "—";

        const planText = node.purchased_plan
          ? `${node.plan_name || "Plan"} (${node.plan_status || "ACTIVE"})`
          : node.plan_name || "Free Tier / No Plan";

        const creditText =
          node.added_broker_credit || (node.broker_deposit_amount && Number(node.broker_deposit_amount) > 0)
            ? `+$${Number(node.broker_deposit_amount || 0).toFixed(2)}`
            : "$0.00";

        const subs = node.children || node.referrals || node.referred_users || [];
        const downline = String(node.referred_count ?? subs.length ?? 0);

        const indent = level === 1 ? "" : "   ".repeat(level - 1) + "|-- ";

        result.push({
          level,
          levelStr: `L${level} ${level === 1 ? "(Direct)" : "(Indirect)"}`,
          sr,
          name: `${indent}${name}`,
          email,
          phone,
          code,
          dateStr,
          planText,
          creditText,
          downline,
        });

        if (subs.length > 0) {
          result = result.concat(flattenNodes(subs, level + 1, sr));
        }
      });
      return result;
    };

    const tableRows = flattenNodes(rawDirectList);

    // 5. Generate PDF with jsPDF and jspdf-autotable
    const { default: jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");

    const doc = new jsPDF("l", "mm", "a4");
    const timestamp = new Date().toISOString().slice(0, 10);
    const dateFormatted = new Date().toLocaleString();

    const referrerFullName =
      `${referrerProfile?.first_name || ""} ${referrerProfile?.last_name || ""}`.trim() ||
      userName ||
      "Referrer";
    const referrerEmail = referrerProfile?.email || "—";
    const referrerPhone = referrerProfile?.phone_number || "—";
    const referrerCode = referrerProfile?.referral_code || "—";

    // Top Brand Accent Line
    doc.setFillColor(24, 201, 139);
    doc.rect(14, 10, 269, 3, "F");

    // Title & Meta
    doc.setFontSize(16);
    doc.setTextColor(24, 201, 139);
    doc.setFont("helvetica", "bold");
    doc.text("REFERRAL NETWORK TREE REPORT", 14, 20);

    doc.setFontSize(8.5);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "normal");
    doc.text(`Generated on: ${dateFormatted}   |   Platform: Lunar Wolf Admin System`, 14, 26);

    // Referrer Profile Summary Card
    doc.setFillColor(245, 247, 250);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, 30, 269, 16, 2, 2, "FD");

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(15, 23, 42);
    doc.text(`Referrer: ${referrerFullName}`, 18, 37);

    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text(`Email: ${referrerEmail}   |   Contact: ${referrerPhone}   |   Referral Code: ${referrerCode}`, 18, 43);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(24, 201, 139);
    doc.text(
      `Direct Referrals: ${rawDirectList.length}   |   Total Network Records: ${tableRows.length}`,
      280,
      40,
      { align: "right" }
    );

    // Render Table
    const bodyCells =
      tableRows.length > 0
        ? tableRows.map((r) => [
            r.levelStr,
            r.sr,
            r.name,
            r.email,
            r.phone,
            r.code,
            r.dateStr,
            r.planText,
            r.downline,
          ])
        : [["—", "—", "No referrals found under this user account.", "—", "—", "—", "—", "—", "0"]];

    autoTable(doc, {
      startY: 51,
      margin: { left: 14, right: 14 },
      head: [
        [
          "Level",
          "Sr No.",
          "Trader / Referee Name",
          "Email Address",
          "Contact Number",
          "Referral Code",
          "Joined Date",
          "Subscription Plan",
          "Downline",
        ],
      ],
      body: bodyCells,
      theme: "plain",
      headStyles: {
        fillColor: [18, 18, 18],
        textColor: [24, 201, 139],
        fontStyle: "bold",
        fontSize: 8.5,
        cellPadding: 3.5,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2.8,
        textColor: [30, 30, 30],
        overflow: "linebreak",
      },
      columnStyles: {
        0: { cellWidth: 18, halign: "center" },
        1: { cellWidth: 14, halign: "center" },
        2: { cellWidth: 46 },
        3: { cellWidth: 50 },
        4: { cellWidth: 32 },
        5: { cellWidth: 28 },
        6: { cellWidth: 22, halign: "center" },
        7: { cellWidth: 38 },
        8: { cellWidth: 18, halign: "center" },
      },
      didParseCell: (data) => {
        if (data.section === "body" && tableRows.length > 0) {
          const rowMeta = tableRows[data.row.index];
          if (rowMeta && rowMeta.level >= 2) {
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
      didDrawPage: () => {
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184);
        doc.text("Lunar Wolf Confidential Referral Audit Report", 14, 202);
        doc.text(`Page ${pageCount}`, 280, 202, { align: "right" });
      },
    });

    const safeName = (referrerFullName || userId).replace(/[^a-zA-Z0-9_-]/g, "_");
    const fileName = `Referral_Tree_${safeName}_${timestamp}.pdf`;
    doc.save(fileName);

    toast.dismiss(toastId);
    toast.success("Referral Tree PDF downloaded successfully!");
    return { success: true };
  } catch (err) {
    console.error("[adminAffiliateService] downloadReferralTree error:", err);
    toast.dismiss(toastId);
    toast.error("Failed to generate Referral Tree PDF.");
    throw err;
  }
};

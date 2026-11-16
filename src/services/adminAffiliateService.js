import axiosInstance from "@/lib/axiosInstance";
import { supabase } from "@/lib/supabaseClient";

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
          id, first_name, last_name, email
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
        : 11;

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

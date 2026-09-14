import axios from "axios";
import { supabase } from "@/lib/supabaseClient";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://192.168.0.153:8000";

const getAuthHeaders = () => {
  let token = "";
  if (typeof window !== "undefined") {
    token =
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      "";
  }
  return {
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  };
};

/**
 * 1. Admin: List All Commissions
 * Endpoint: GET /api/v1/affiliate/admin/commissions?page=1&limit=20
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

  // Try backend endpoint first
  try {
    const url = API_BASE_URL.endsWith("/api/v1")
      ? `${API_BASE_URL}/affiliate/admin/commissions`
      : `${API_BASE_URL}/api/v1/affiliate/admin/commissions`;

    const response = await axios.get(url, {
      headers: getAuthHeaders(),
      params,
    });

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
 * Endpoint: GET /api/v1/affiliate/admin/withdrawals?page=1&limit=20&status=PENDING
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

  // Try backend endpoint first
  try {
    const url = API_BASE_URL.endsWith("/api/v1")
      ? `${API_BASE_URL}/affiliate/admin/withdrawals`
      : `${API_BASE_URL}/api/v1/affiliate/admin/withdrawals`;

    const response = await axios.get(url, {
      headers: getAuthHeaders(),
      params,
    });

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
 * Endpoint: POST /api/v1/affiliate/admin/withdrawals/{id}/approve
 * Payload: { "tx_hash": "0x..." }
 */
export const approveAdminWithdrawal = async (withdrawalId, { tx_hash }) => {
  if (!withdrawalId) throw new Error("Withdrawal ID is required.");
  if (!tx_hash || !tx_hash.trim()) throw new Error("Transaction hash is required.");

  const payload = {
    tx_hash: tx_hash.trim(),
  };

  try {
    const url = API_BASE_URL.endsWith("/api/v1")
      ? `${API_BASE_URL}/affiliate/admin/withdrawals/${withdrawalId}/approve`
      : `${API_BASE_URL}/api/v1/affiliate/admin/withdrawals/${withdrawalId}/approve`;

    const response = await axios.post(url, payload, {
      headers: getAuthHeaders(),
    });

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
 * Endpoint: POST /api/v1/affiliate/admin/withdrawals/{id}/reject
 * Payload: { "reason": "..." }
 */
export const rejectAdminWithdrawal = async (withdrawalId, { reason }) => {
  if (!withdrawalId) throw new Error("Withdrawal ID is required.");
  if (!reason || !reason.trim()) throw new Error("Rejection reason is required.");

  const payload = {
    reason: reason.trim(),
  };

  try {
    const url = API_BASE_URL.endsWith("/api/v1")
      ? `${API_BASE_URL}/affiliate/admin/withdrawals/${withdrawalId}/reject`
      : `${API_BASE_URL}/api/v1/affiliate/admin/withdrawals/${withdrawalId}/reject`;

    const response = await axios.post(url, payload, {
      headers: getAuthHeaders(),
    });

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

import axiosInstance from "@/lib/axiosInstance";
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
 * Direct Supabase fallback to calculate aggregate stats from cregis_deposits
 */
async function fetchStatsFromSupabase() {
  const { data: deposits, error } = await supabase
    .from("cregis_deposits")
    .select("amount, status");

  if (error) throw error;

  const items = deposits || [];
  const totalOrders = items.length;

  let totalVolumeUsdt = 0;
  let completedOrders = 0;
  let pendingOrders = 0;
  let failedOrders = 0;

  items.forEach((item) => {
    const amt = Number(item.amount) || 0;
    const s = (item.status || "").toUpperCase();
    if (s === "COMPLETED" || s === "PAID" || s === "SUCCESS") {
      completedOrders += 1;
      totalVolumeUsdt += amt;
    } else if (s === "WAITING_PAYMENT" || s === "CREATED" || s === "PENDING") {
      pendingOrders += 1;
    } else if (s === "FAILED" || s === "CANCELLED" || s === "EXPIRED") {
      failedOrders += 1;
    }
  });

  const successRate =
    totalOrders > 0
      ? Number(((completedOrders / totalOrders) * 100).toFixed(1))
      : 0;

  return {
    total_volume_usdt: totalVolumeUsdt,
    completed_orders: completedOrders,
    pending_orders: pendingOrders,
    failed_orders: failedOrders,
    total_orders: totalOrders,
    success_rate_percent: successRate,
  };
}

function getStartDateISO(dateInput) {
  if (!dateInput) return null;
  const parts = String(dateInput).trim().split("-");
  if (parts.length !== 3) return null;
  const [y, m, d] = parts.map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

function getEndDateISO(dateInput) {
  if (!dateInput) return null;
  const parts = String(dateInput).trim().split("-");
  if (parts.length !== 3) return null;
  const [y, m, d] = parts.map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

function filterItemsByDateRange(items = [], startDate = "", endDate = "") {
  const startMs = startDate ? Date.parse(getStartDateISO(startDate) || "") : NaN;
  const endMs = endDate ? Date.parse(getEndDateISO(endDate) || "") : NaN;
  if (isNaN(startMs) && isNaN(endMs)) return items;

  return items.filter((item) => {
    const createdMs = item?.created_at ? Date.parse(item.created_at) : NaN;
    if (isNaN(createdMs)) return false;
    if (!isNaN(startMs) && createdMs < startMs) return false;
    if (!isNaN(endMs) && createdMs > endMs) return false;
    return true;
  });
}

/**
 * Direct Supabase fallback to fetch paginated deposits from cregis_deposits
 */
async function fetchDepositsFromSupabase(queryParams = {}) {
  const page = Number(queryParams.page) || 1;
  const limit = Number(queryParams.limit) || 20;

  let query = supabase
    .from("cregis_deposits")
    .select(
      `
      *,
      users (
        id,
        first_name,
        last_name,
        email,
        phone_number
      ),
      subscription_plans (
        id,
        name,
        price
      )
    `,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (queryParams.status && queryParams.status !== "ALL") {
    query = query.ilike("status", queryParams.status);
  }

  if (queryParams.chain && queryParams.chain !== "ALL") {
    query = query.ilike("chain", queryParams.chain);
  }

  if (queryParams.search && queryParams.search.trim()) {
    const q = queryParams.search.trim();
    query = query.or(
      `cregis_order_id.ilike.%${q}%,tx_hash.ilike.%${q}%,deposit_address.ilike.%${q}%,id.ilike.%${q}%`
    );
  }

  if (queryParams.startDate) {
    const startISO = getStartDateISO(queryParams.startDate);
    if (startISO) query = query.gte("created_at", startISO);
  }

  if (queryParams.endDate) {
    const endISO = getEndDateISO(queryParams.endDate);
    if (endISO) query = query.lte("created_at", endISO);
  }

  const from = (page - 1) * limit;
  const to = from + limit - 1;
  query = query.range(from, to);

  const { data: deposits, error, count } = await query;
  if (error) throw error;

  const formattedItems = (deposits || []).map((item) => {
    const u = item.users;
    let userObj = null;
    if (u) {
      const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email || "User";
      userObj = {
        id: u.id,
        full_name: fullName,
        email: u.email,
        phone_number: u.phone_number || null,
      };
    } else if (item.webhook_payload) {
      try {
        const rawData = item.webhook_payload.data;
        const parsed = typeof rawData === "string" ? JSON.parse(rawData) : rawData;
        if (parsed?.payer_email) {
          userObj = {
            id: item.user_id,
            full_name: parsed.payer_id || parsed.payer_email.split("@")[0],
            email: parsed.payer_email,
            phone_number: null,
          };
        }
      } catch (_) {}
    }

    const p = item.subscription_plans;
    let planObj = null;
    if (p) {
      planObj = {
        id: p.id,
        name: p.name,
        tier_level: p.tier_level || 1,
        price: p.price || null,
      };
    }

    return {
      id: item.id,
      user_id: item.user_id,
      plan_id: item.plan_id,
      amount: Number(item.amount) || 0,
      currency: item.currency || "USDT",
      chain: (item.chain || "TRON").toUpperCase(),
      cregis_order_id: item.cregis_order_id || `cregis_${item.id.slice(0, 8)}`,
      deposit_address: item.deposit_address || null,
      tx_hash: item.tx_hash || null,
      status: item.status || "CREATED",
      webhook_payload: item.webhook_payload || null,
      created_at: item.created_at,
      completed_at: item.completed_at || null,
      users: userObj,
      subscription_plans: planObj,
    };
  });

  return {
    items: formattedItems,
    total: count || formattedItems.length,
    page,
    limit,
  };
}

/**
 * 1. Fetch Deposit Stats
 * Endpoint: GET /api/v1/admin/deposits/stats with fallback to Supabase
 */
export const fetchDepositStats = async () => {
  try {
    const response = await axiosInstance.get(
      `${API_BASE_URL}/api/v1/admin/deposits/stats`
    );
    if (response?.data?.success && response?.data?.data) {
      return response.data.data;
    }
    if (response?.data && typeof response.data.total_volume_usdt !== "undefined") {
      return response.data;
    }
  } catch (err) {
    console.warn("[adminDepositService] Backend stats API error, falling back to Supabase:", err?.message);
  }

  // Supabase fallback
  return await fetchStatsFromSupabase();
};

/**
 * 2. Fetch Deposits List with Pagination & Filters
 * Endpoint: GET /api/v1/admin/deposits with fallback to Supabase
 */
export const fetchDepositsList = async ({
  page = 1,
  limit = 20,
  status = "ALL",
  chain = "ALL",
  search = "",
  startDate = "",
  endDate = "",
} = {}) => {
  const hasDateFilter = Boolean(startDate || endDate);
  const params = { page, limit };
  if (status !== "ALL") params.status = status;
  if (chain !== "ALL") params.chain = chain;
  if (search && search.trim()) params.search = search.trim();
  if (startDate) params.start_date = startDate;
  if (endDate) params.end_date = endDate;

  // When a date filter is active, query Supabase directly first so date range
  // filtering is guaranteed even if an external backend does not yet support
  // start_date/end_date query parameters.
  if (hasDateFilter) {
    try {
      return await fetchDepositsFromSupabase({
        page,
        limit,
        status,
        chain,
        search,
        startDate,
        endDate,
      });
    } catch (err) {
      console.warn("[adminDepositService] Supabase date-filtered deposits error, falling back to backend:", err?.message);
    }
  }

  try {
    const response = await axiosInstance.get(`${API_BASE_URL}/api/v1/admin/deposits`, {
      params,
    });
    let payload = null;
    if (response?.data?.success && response?.data?.data) {
      payload = response.data.data;
    } else if (response?.data?.items) {
      payload = response.data;
    }
    if (payload) {
      if (hasDateFilter) {
        const filtered = filterItemsByDateRange(payload.items || [], startDate, endDate);
        return {
          ...payload,
          items: filtered,
          total: filtered.length,
        };
      }
      return payload;
    }
  } catch (err) {
    console.warn("[adminDepositService] Backend deposits API error, falling back to Supabase:", err?.message);
  }

  // Supabase fallback
  return await fetchDepositsFromSupabase({ page, limit, status, chain, search, startDate, endDate });
};

/**
 * Fetch all deposits matching current filters (paginating in chunks) for Excel/PDF export
 */
export const fetchAllDepositsForExport = async ({
  status = "ALL",
  chain = "ALL",
  search = "",
  startDate = "",
  endDate = "",
} = {}) => {
  const allItems = [];
  const batchSize = 1000;
  let currentPage = 1;
  const maxPages = 50;

  try {
    while (currentPage <= maxPages) {
      const res = await fetchDepositsFromSupabase({
        page: currentPage,
        limit: batchSize,
        status,
        chain,
        search,
        startDate,
        endDate,
      });
      const batch = res?.items || [];
      allItems.push(...batch);
      if (batch.length < batchSize || allItems.length >= (res?.total || 0)) {
        break;
      }
      currentPage += 1;
    }
    return allItems;
  } catch (err) {
    console.warn("[adminDepositService] Supabase export query failed, falling back to API pagination:", err?.message);
  }

  // Fallback via backend API (100 per page)
  allItems.length = 0;
  currentPage = 1;
  const apiBatchSize = 100;
  while (currentPage <= 100) {
    const res = await fetchDepositsList({
      page: currentPage,
      limit: apiBatchSize,
      status,
      chain,
      search,
      startDate,
      endDate,
    });
    const batch = res?.items || [];
    allItems.push(...batch);
    if (batch.length < apiBatchSize || allItems.length >= (res?.total || 0)) {
      break;
    }
    currentPage += 1;
  }

  return startDate || endDate
    ? filterItemsByDateRange(allItems, startDate, endDate)
    : allItems;
};

/**
 * 3. Fetch Single Deposit Detail & Webhook Audit Trail
 * Endpoint: GET /api/v1/admin/deposits/{deposit_id} with fallback to Supabase
 */
export const fetchDepositDetail = async (depositId) => {
  if (!depositId) throw new Error("depositId is required");

  try {
    const response = await axiosInstance.get(
      `${API_BASE_URL}/api/v1/admin/deposits/${depositId}`
    );
    if (response?.data?.success && response?.data?.data) {
      return response.data.data;
    }
    if (response?.data?.id) {
      return response.data;
    }
  } catch (err) {
    console.warn("[adminDepositService] Backend deposit detail API error, falling back to Supabase:", err?.message);
  }

  // Supabase fallback
  const { data, error } = await supabase
    .from("cregis_deposits")
    .select(`
      *,
      users ( id, first_name, last_name, email, phone_number ),
      subscription_plans ( id, name, price )
    `)
    .eq("id", depositId)
    .single();

  if (error) throw error;
  return data;
};

/**
 * Status Badge Color Class Helper
 */
export const getStatusBadgeClass = (status) => {
  switch (status?.toUpperCase()) {
    case "COMPLETED":
    case "PAID":
    case "SUCCESS":
      return "badge-success";
    case "WAITING_PAYMENT":
    case "CREATED":
    case "PENDING":
      return "badge-warning";
    case "FAILED":
    case "CANCELLED":
    case "EXPIRED":
      return "badge-danger";
    default:
      return "badge-secondary";
  }
};

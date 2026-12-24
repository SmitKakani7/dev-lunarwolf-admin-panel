import { supabase } from "@/lib/supabaseClient";
import axiosInstance from "@/lib/axiosInstance";

/**
 * Fetch history using Supabase stored procedure / RPC function `get_user_history`.
 */
export async function fetchUserHistoryFromRPC(userId, type, { page = 1, limit = 10 } = {}) {
  const { data, error } = await supabase.rpc("get_user_history", {
    p_user_id: userId,
    p_type: type,
    p_page: page,
    p_limit: limit,
  });

  if (error) {
    console.warn(`Supabase RPC get_user_history error for type ${type}, falling back to direct table query:`, error.message);
    throw error;
  }

  if (data && typeof data === "object") {
    return {
      data: data.data || [],
      total: data.total || 0,
      page: data.page || page,
      limit: data.limit || limit,
      total_pages: data.total_pages || 0,
    };
  }

  return { data: [], total: 0, total_pages: 0 };
}

export async function fetchQuestionHistory(userId, { page = 1, limit = 10 } = {}) {
  try {
    return await fetchUserHistoryFromRPC(userId, "questions", { page, limit });
  } catch {
    // Fallback: direct table query if RPC function is not yet executed in Supabase SQL editor
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from("user_question_history")
      .select("id, user_id, question, answer, credits, created_at, updated_at", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      total_pages: Math.ceil((count || 0) / limit),
    };
  }
}

export async function fetchBlogHistory(userId, { page = 1, limit = 10 } = {}) {
  try {
    return await fetchUserHistoryFromRPC(userId, "blogs", { page, limit });
  } catch {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from("user_blog_history")
      .select("id, user_id, title, content, credits, created_at, updated_at", { count: "exact" })
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      total_pages: Math.ceil((count || 0) / limit),
    };
  }
}

export async function fetchAnalysisHistory(userId, { page = 1, limit = 10 } = {}) {
  try {
    return await fetchUserHistoryFromRPC(userId, "analysis", { page, limit });
  } catch {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from("user_analysis_history")
      .select(
        "id, user_id, trade, symbol, timeframe, current_price, support_price, resistance_price, trade_call, entry, stop_loss, targets, risk_reward, confidence, rationale, content, status, message, credits, created_at, updated_at",
        { count: "exact" }
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;
    return {
      data: data || [],
      total: count || 0,
      total_pages: Math.ceil((count || 0) / limit),
    };
  }
}

export async function fetchCreditHistory(userOrParams = null, maybeParams = {}) {
  let userId = null;
  let params = {};

  if (typeof userOrParams === "string" || userOrParams === null) {
    userId = userOrParams;
    params = maybeParams || {};
  } else if (typeof userOrParams === "object") {
    userId = userOrParams.userId || null;
    params = userOrParams;
  }

  const page = params.page || 1;
  const limit = params.limit || 10;
  const type = params.type || "all";
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  try {
    // Attempt select with joined user records for recipient user and admin (added_by)
    let query = supabase
      .from("credit_history")
      .select(
        `
        id,
        user_id,
        amount,
        transaction_type,
        description,
        created_at,
        added_by,
        user:users!credit_history_user_id_fkey (
          id,
          first_name,
          last_name,
          email
        ),
        added_by_user:users!credit_history_added_by_fkey (
          id,
          first_name,
          last_name,
          email
        )
      `,
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    // Only show records where added_by is passed (not null)
    query = query.not("added_by", "is", null);

    if (userId && userId !== "all") {
      query = query.eq("user_id", userId);
    }
    if (type && type !== "all") {
      query = query.eq("transaction_type", type);
    }

    const { data, error, count } = await query;
    if (error) throw error;

    return {
      data: data || [],
      total: count || 0,
      total_pages: Math.ceil((count || 0) / limit),
    };
  } catch (err) {
    // Fallback: direct table query without join in case FK constraint name is not matched
    let query = supabase
      .from("credit_history")
      .select("id, user_id, amount, transaction_type, description, created_at, added_by", { count: "exact" })
      .not("added_by", "is", null)
      .order("created_at", { ascending: false })
      .range(from, to);

    if (userId && userId !== "all") {
      query = query.eq("user_id", userId);
    }
    if (type && type !== "all") {
      query = query.eq("transaction_type", type);
    }

    const { data, error, count } = await query;
    if (error) throw error;

    // Resolve both recipient user and added_by admin user info
    const allUserIds = [
      ...new Set([
        ...(data || []).map((r) => r.user_id),
        ...(data || []).map((r) => r.added_by),
      ].filter(Boolean)),
    ];

    let usersMap = {};
    if (allUserIds.length > 0) {
      try {
        const { data: usersData } = await supabase
          .from("users")
          .select("id, first_name, last_name, email")
          .in("id", allUserIds);

        (usersData || []).forEach((u) => {
          usersMap[u.id] = u;
        });
      } catch (uErr) {
        console.warn("Could not fetch users for credit history:", uErr.message);
      }
    }

    const enriched = (data || []).map((item) => ({
      ...item,
      user: item.user || (item.user_id ? usersMap[item.user_id] : null),
      added_by_user: item.added_by_user || (item.added_by ? usersMap[item.added_by] : null),
    }));

    return {
      data: enriched,
      total: count || 0,
      total_pages: Math.ceil((count || 0) / limit),
    };
  }
}

/**
 * Fetch past Website Updates & Announcements directly from Supabase user_notifications table.
 * @param {number} page  - Current page number (starts at 1)
 * @param {number} limit - Number of records per page (default: 10)
 */
export async function getWebsiteUpdates(page = 1, limit = 10) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await supabase
    .from("user_notifications")
    .select(
      "id, event_type, title, message, data, priority, created_at",
      { count: "exact" }
    )
    .eq("category", "website_updates")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    console.error("Supabase user_notifications query error:", error.message);
    throw error;
  }

  return {
    notifications: data || [],
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

/**
 * Publish / Broadcast Website Update or Announcement via Admin API
 * Calls POST /admin/website-updates
 * @param {Object} payload - { update_type, title, message, version, link, priority }
 */
export async function broadcastWebsiteUpdate(payload) {
  const VALID_PRIORITIES = ["low", "normal", "high", "critical"];
  const rawPriority = String(payload.priority || "normal").toLowerCase().trim();
  const priority = VALID_PRIORITIES.includes(rawPriority) ? rawPriority : "normal";

  const requestBody = {
    update_type: payload.update_type,
    title: payload.title,
    message: payload.message,
    version: payload.version || null,
    link: payload.link || null,
    priority,
  };

  const response = await axiosInstance.post("/admin/website-updates", requestBody);
  return response.data;
}
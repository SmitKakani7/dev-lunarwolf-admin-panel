import { supabase } from "@/lib/supabaseClient";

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

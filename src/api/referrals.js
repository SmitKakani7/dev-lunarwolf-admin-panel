import axiosInstance from "@/lib/axiosInstance";
import { supabase } from "@/lib/supabaseClient";

const BASE = "/admin/referrals";

/**
 * Fetch the referrals list from Backend API
 * @param {Object} params - Query parameters, e.g. { user_id }
 */
export const getReferrals = (params) => axiosInstance.get(BASE, { params });

/**
 * Fetch referrals list directly from Supabase RPC function `get_referrals_summary`
 * @param {string|null} userId - Optional user ID to filter by specific referrer
 * @param {Object} pagination - { page, limit }
 */
export async function getReferralsFromSupabase(userId = null, { page = 1, limit = 10 } = {}) {
  try {
    const { data, error } = await supabase.rpc("get_referrals_summary", {
      p_user_id: userId || null,
    });

    if (error) {
      console.warn("Supabase RPC get_referrals_summary error, falling back to users table query:", error.message);
      throw error;
    }

    if (Array.isArray(data)) {
      if (userId) return data;
      const from = (page - 1) * limit;
      return {
        data: data.slice(from, from + limit),
        total: data.length,
        page,
        limit,
      };
    }
    if (data && typeof data === "object") {
      const list = data.referrals || data.data || (data.user_id || data.id || data.referred_users ? [data] : []);
      if (userId) return list;
      const from = (page - 1) * limit;
      return {
        data: list.slice(from, from + limit),
        total: data.total || list.length,
        page,
        limit,
      };
    }

    return { data: [], total: 0, page, limit };
  } catch (err) {
    // Fallback: Query directly from users table if RPC function is not yet created in Supabase
    return await fallbackReferralsQuery(userId, { page, limit });
  }
}

/**
 * Direct Supabase table fallback in case RPC is not yet created in SQL editor
 */
async function fallbackReferralsQuery(userId = null, { page = 1, limit = 10 } = {}) {
  // 1. Fetch all referees (users who have a referred_by_id)
  let refereeQuery = supabase
    .from("users")
    .select("id, first_name, last_name, email, phone_number, referral_code, created_at, referred_by_id, approval_status")
    .not("referred_by_id", "is", null);

  if (userId) {
    refereeQuery = refereeQuery.eq("referred_by_id", userId);
  }

  const { data: referees, error: refereeErr } = await refereeQuery;
  if (refereeErr) throw refereeErr;

  // Group referees by referrer ID
  const refereeMap = {};
  (referees || []).forEach((referee) => {
    const refId = referee.referred_by_id;
    if (!refereeMap[refId]) {
      refereeMap[refId] = [];
    }
    refereeMap[refId].push(referee);
  });

  const referrerIds = Object.keys(refereeMap);
  if (referrerIds.length === 0 && !userId) return { data: [], total: 0, page, limit };

  // 2. Fetch referrer user details
  let referrerQuery = supabase
    .from("users")
    .select("id, first_name, last_name, email, phone_number, referral_code, created_at");

  if (userId) {
    referrerQuery = referrerQuery.eq("id", userId);
  } else {
    referrerQuery = referrerQuery.in("id", referrerIds);
  }

  const { data: referrers, error: refErr } = await referrerQuery;
  if (refErr) throw refErr;

  const fullList = (referrers || [])
    .map((u) => ({
      user_id: u.id,
      first_name: u.first_name,
      last_name: u.last_name,
      email: u.email,
      phone_number: u.phone_number,
      referral_code: u.referral_code,
      created_at: u.created_at,
      referred_count: (refereeMap[u.id] || []).length,
      referred_users: refereeMap[u.id] || [],
    }))
    .sort((a, b) => b.referred_count - a.referred_count);

  if (userId) return fullList;

  const from = (page - 1) * limit;
  return {
    data: fullList.slice(from, from + limit),
    total: fullList.length,
    page,
    limit,
  };
}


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
 */
export async function getReferralsFromSupabase(userId = null) {
  try {
    const { data, error } = await supabase.rpc("get_referrals_summary", {
      p_user_id: userId || null,
    });

    if (error) {
      console.warn("Supabase RPC get_referrals_summary error, falling back to users table query:", error.message);
      throw error;
    }

    if (Array.isArray(data)) return data;
    if (data && typeof data === "object") {
      if (Array.isArray(data.referrals)) return data.referrals;
      if (Array.isArray(data.data)) return data.data;
      if (data.user_id || data.id || data.referred_users) return [data];
    }

    return [];
  } catch (err) {
    // Fallback: Query directly from users table if RPC function is not yet created in Supabase
    return await fallbackReferralsQuery(userId);
  }
}

/**
 * Direct Supabase table fallback in case RPC is not yet created in SQL editor
 */
async function fallbackReferralsQuery(userId = null) {
  // 1. Fetch all referees (users who have a referred_by_id)
  let refereeQuery = supabase
    .from("users")
    .select("id, first_name, last_name, email, referral_code, created_at, referred_by_id, approval_status")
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
  if (referrerIds.length === 0 && !userId) return [];

  // 2. Fetch referrer user details
  let referrerQuery = supabase
    .from("users")
    .select("id, first_name, last_name, email, referral_code, created_at");

  if (userId) {
    referrerQuery = referrerQuery.eq("id", userId);
  } else {
    referrerQuery = referrerQuery.in("id", referrerIds);
  }

  const { data: referrers, error: refErr } = await referrerQuery;
  if (refErr) throw refErr;

  return (referrers || [])
    .map((u) => ({
      user_id: u.id,
      first_name: u.first_name,
      last_name: u.last_name,
      email: u.email,
      referral_code: u.referral_code,
      created_at: u.created_at,
      referred_count: (refereeMap[u.id] || []).length,
      referred_users: refereeMap[u.id] || [],
    }))
    .sort((a, b) => b.referred_count - a.referred_count);
}


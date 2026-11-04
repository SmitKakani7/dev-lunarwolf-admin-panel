import { supabase } from "@/lib/supabaseClient";
import { addUserCredits } from "@/api/users";

// ─── Users ───────────────────────────────────────────────────────────────────

export async function fetchUsersFromSupabase({
  page = 1,
  limit = 10,
  search = "",
  role_id = "",
  country = "",
  country_code = "",
  start_date = "",
  end_date = "",
  credit_utilization = "",
  email_verified = "",
  login_bonus = "",
  numeric_field = "",
  numeric_operator = "",
  numeric_value = "",
  utm_source = "",
  utm_medium = "",
  utm_campaign = "",
} = {}) {
  const effectiveCountry = country_code || country || "";
  // If email_verified, country, or date filter is active, use fallback table fetcher for guaranteed filtering
  if (
    (email_verified && email_verified !== "all") ||
    (effectiveCountry && effectiveCountry !== "all") ||
    Boolean(start_date) ||
    Boolean(end_date)
  ) {
    return await fallbackTableFetchUsers({
      page,
      limit,
      search,
      role_id,
      country: effectiveCountry,
      country_code: effectiveCountry,
      start_date,
      end_date,
      credit_utilization,
      email_verified,
      login_bonus,
      numeric_field,
      numeric_operator,
      numeric_value,
      utm_source,
      utm_medium,
      utm_campaign,
    });
  }

  // Primary: Execute single Supabase RPC function `get_filtered_users`
  try {
    // Fetch the "user" role ID to filter out employees and admins
    let userRoleId = null;
    try {
      const { data: userRoleData } = await supabase
        .from("roles")
        .select("id")
        .ilike("name", "user")
        .maybeSingle();
      if (userRoleData) userRoleId = userRoleData.id;
    } catch (e) {
      console.error("Error fetching user role id for RPC:", e);
    }

    const { data, error } = await supabase.rpc("get_filtered_users", {
      p_page: page,
      p_limit: limit,
      p_search: search || null,
      p_role_id: userRoleId, // Strictly restrict to 'user' role only — exclude employees & admins
      p_filter: credit_utilization || null,
      p_login_bonus: login_bonus || null,
      p_num_field: numeric_field || null,
      p_num_operator: numeric_operator || null,
      p_num_value: numeric_value !== "" && numeric_value !== undefined ? Number(numeric_value) : null,
      p_utm_source: utm_source || null,
      p_utm_medium: utm_medium || null,
      p_utm_campaign: utm_campaign || null,
    });

    if (error) {
      console.warn("Supabase RPC get_filtered_users error, falling back to direct table query:", error.message);
      throw error;
    }

    if (data && typeof data === "object") {
      const rawList = Array.isArray(data) ? data : (data.users || data.data || []);
      const userList = rawList.map((u) => ({
        ...u,
        roles: u.roles || (u.role_name ? { name: u.role_name } : undefined),
      }));
      // Enrich current_stage, is_phone_verified, phone_number & country from users table if RPC response does not return them
      if (userList.length > 0 && (userList[0].current_stage === undefined || userList[0].is_phone_verified === undefined || userList[0].phone_number === undefined)) {
        const userIds = userList.map((u) => u.id).filter(Boolean);
        if (userIds.length > 0) {
          const { data: enrichedRows } = await supabase
            .from("users")
            .select("id, current_stage, is_phone_verified, phone_number, country")
            .in("id", userIds);
          if (enrichedRows && enrichedRows.length > 0) {
            const enrichMap = {};
            enrichedRows.forEach((r) => {
              enrichMap[r.id] = r;
            });
            userList.forEach((u) => {
              if (u.current_stage === undefined) {
                u.current_stage = enrichMap[u.id]?.current_stage ?? null;
              }
              if (u.is_phone_verified === undefined) {
                u.is_phone_verified = enrichMap[u.id]?.is_phone_verified ?? false;
              }
              if (u.phone_number === undefined) {
                u.phone_number = enrichMap[u.id]?.phone_number ?? null;
              }
              if (u.country === undefined) {
                u.country = enrichMap[u.id]?.country ?? null;
              }
            });
          }
        }
      }
      return {
        data: userList,
        total: data.total ?? userList.length,
        page: data.page ?? page,
        limit: data.limit ?? limit,
        total_pages: data.total_pages ?? Math.ceil((data.total ?? userList.length) / (data.limit || limit || 10)),
      };
    }
  } catch (err) {
    // Fallback: Direct table query if RPC is not yet created in Supabase SQL editor
    return await fallbackTableFetchUsers({
      page,
      limit,
      search,
      role_id,
      country,
      start_date,
      end_date,
      credit_utilization,
      email_verified,
      login_bonus,
      numeric_field,
      numeric_operator,
      numeric_value,
      utm_source,
      utm_medium,
      utm_campaign,
    });
  }
}

/**
 * Fallback table fetcher if RPC function is not yet created in SQL Editor
 */
async function fallbackTableFetchUsers({
  page = 1,
  limit = 10,
  search = "",
  role_id = "",
  country = "",
  country_code = "",
  start_date = "",
  end_date = "",
  credit_utilization = "",
  email_verified = "",
  login_bonus = "",
  numeric_field = "",
  numeric_operator = "",
  numeric_value = "",
  utm_source = "",
  utm_medium = "",
  utm_campaign = "",
} = {}) {
  let userRoleId = null;
  try {
    const { data: userRoleData } = await supabase
      .from("roles")
      .select("id")
      .ilike("name", "user")
      .maybeSingle();
    if (userRoleData) userRoleId = userRoleData.id;
  } catch (e) {
    console.error("Error fetching user role id:", e);
  }

  const hasSearch = search && search.trim() !== "";
  const hasRole = role_id !== "";
  const hasCountry = country && country.trim() !== "" && country !== "all";
  const hasStartDate = Boolean(start_date && start_date.trim() !== "");
  const hasEndDate = Boolean(end_date && end_date.trim() !== "");
  const hasUtilizationFilter = credit_utilization && credit_utilization !== "all";
  const hasEmailVerifiedFilter = email_verified && email_verified !== "all";
  const hasLoginBonusFilter = login_bonus && login_bonus !== "all";
  const hasNumericFilter = numeric_field && numeric_operator && numeric_value !== undefined && numeric_value !== "";
  const hasUtmSourceFilter = utm_source && utm_source.trim() !== "";
  const hasUtmMediumFilter = utm_medium && utm_medium.trim() !== "";
  const hasUtmCampaignFilter = utm_campaign && utm_campaign.trim() !== "";

  const [usersRes, creditsRes, historyRes, depositHistoryRes, lotsHistoryRes] = await Promise.all([
    supabase.from("users").select(`
      *,
      roles!users_role_id_fkey(name)
    `),
    supabase.from("user_credit_management").select("user_id, available_credits, total_credits"),
    supabase
      .from("credit_history")
      .select("user_id, amount")
      .eq("transaction_type", "add")
      .or("description.ilike.%Newera%,description.ilike.%popup%,description.ilike.%Automatic credits awarded%,description.ilike.%Automatic credits%"),
    supabase
      .from("credit_history")
      .select("user_id")
      .eq("transaction_type", "add")
      .ilike("description", "%deposit%"),
    supabase
      .from("credit_history")
      .select("user_id")
      .eq("transaction_type", "add")
      .or("description.ilike.%lot%,description.ilike.%lots%")
  ]);

  if (usersRes.error) throw usersRes.error;
  if (creditsRes.error) throw creditsRes.error;

  const creditsMap = {};
  (creditsRes.data || []).forEach((r) => {
    creditsMap[r.user_id] = {
      available: r.available_credits ?? 0,
      total: r.total_credits ?? 0,
    };
  });

  const bonusMap = {};
  (historyRes.data || []).forEach((r) => {
    bonusMap[r.user_id] = (bonusMap[r.user_id] || 0) + (r.amount || 0);
  });

  const neweraUserSet = new Set((historyRes.data || []).map(r => r.user_id));
  const depositUserSet = new Set((depositHistoryRes?.data || []).map(r => r.user_id));
  const lotsUserSet = new Set((lotsHistoryRes?.data || []).map(r => r.user_id));

  let filtered = usersRes.data || [];

  if (hasRole) {
    filtered = filtered.filter((u) => u.role_id === role_id);
  } else if (userRoleId) {
    filtered = filtered.filter((u) => u.role_id === userRoleId);
  }

  if (hasCountry) {
    const target = (country_code || country).trim().toLowerCase();
    const cleanTargetDigits = target.replace(/\D/g, "");
    filtered = filtered.filter((u) => {
      const uCountry = (u.country || "").toLowerCase();
      const uCountryCode = (u.country_code || "").toLowerCase();
      const phone = (u.phone_number || "").toLowerCase();
      const cleanPhoneDigits = phone.replace(/\D/g, "");
      return (
        uCountry === target ||
        uCountryCode === target ||
        (target.startsWith("+") && phone.startsWith(target)) ||
        (cleanTargetDigits && (phone.startsWith(cleanTargetDigits) || cleanPhoneDigits.startsWith(cleanTargetDigits)))
      );
    });
  }

  // Date Filtering on created_at
  if (hasStartDate) {
    const [sY, sM, sD] = start_date.split("-").map(Number);
    const startTimestamp = new Date(sY, sM - 1, sD, 0, 0, 0, 0).getTime();
    filtered = filtered.filter((u) => {
      if (!u.created_at) return false;
      return new Date(u.created_at).getTime() >= startTimestamp;
    });
  }

  if (hasEndDate) {
    const [eY, eM, eD] = end_date.split("-").map(Number);
    const endTimestamp = new Date(eY, eM - 1, eD, 23, 59, 59, 999).getTime();
    filtered = filtered.filter((u) => {
      if (!u.created_at) return false;
      return new Date(u.created_at).getTime() <= endTimestamp;
    });
  }

  if (hasSearch) {
    const q = search.trim().toLowerCase();
    const parts = q.split(/\s+/).filter(Boolean);
    filtered = filtered.filter((u) => {
      const first = (u.first_name || "").toLowerCase();
      const last = (u.last_name || "").toLowerCase();
      const full = `${first} ${last}`.trim();
      const email = (u.email || "").toLowerCase();
      const phone = (u.phone_number || "").toLowerCase();
      const uCountry = (u.country || "").toLowerCase();
      const searchable = `${first} ${last} ${full} ${email} ${phone} ${uCountry}`;

      return parts.every((p) => searchable.includes(p));
    });
  }

  if (hasUtilizationFilter) {
    filtered = filtered.filter((u) => {
      const info = creditsMap[u.id] || { available: 0, total: 0 };
      const used = info.total - info.available;
      if (credit_utilization === "direct") return !u.referred_by_id;
      if (credit_utilization === "referral") return !!u.referred_by_id;
      if (credit_utilization === "utilized") return used > 0;
      if (credit_utilization === "zero_credit") return info.available <= 0;
      if (credit_utilization === "exhausted") return info.total > 0 && info.available <= 0;
      if (credit_utilization === "newera_popup") return neweraUserSet.has(u.id);
      if (credit_utilization === "deposit_credit") return depositUserSet.has(u.id);
      if (credit_utilization === "lots_fetched") return lotsUserSet.has(u.id);
      if (credit_utilization === "has_available") return info.available > 0;
      if (credit_utilization === "out_of_credit") return info.available <= 0;
      if (credit_utilization === "fully_utilized") return info.total > 0 && info.available <= 0;
      if (credit_utilization === "partially_utilized") return info.total > info.available && info.available > 0;
      if (credit_utilization === "unused") return info.total > 0 && info.available === info.total;
      return true;
    });
  }

  if (hasEmailVerifiedFilter) {
    const isTargetVerified = email_verified === "verified";
    filtered = filtered.filter((u) => !!u.is_email_verified === isTargetVerified);
  }

  if (hasLoginBonusFilter) {
    filtered = filtered.filter((u) => {
      const init = bonusMap[u.id] || 0;
      const info = creditsMap[u.id] || { available: 0, total: 0 };
      const used = Math.min(Math.max(0, info.total - info.available), init);
      if (login_bonus === "not_started") return init > 0 && used === 0;
      if (login_bonus === "in_progress") return init > 0 && used > 0 && used < init;
      if (login_bonus === "fully_used") return init > 0 && used >= init;
      return true;
    });
  }

  if (hasNumericFilter) {
    const X = Number(numeric_value);
    if (!isNaN(X)) {
      filtered = filtered.filter((u) => {
        const info = creditsMap[u.id] || { available: 0, total: 0 };
        let val = 0;
        if (numeric_field === "remaining") val = info.available;
        if (numeric_field === "total") val = info.total;
        if (numeric_field === "used") val = info.total - info.available;

        if (numeric_operator === "gt") return val > X;
        if (numeric_operator === "gte") return val >= X;
        if (numeric_operator === "lt") return val < X;
        if (numeric_operator === "lte") return val <= X;
        if (numeric_operator === "eq") return val === X;
        return true;
      });
    }
  }

  if (hasUtmSourceFilter) {
    const srcQuery = utm_source.trim().toLowerCase();
    filtered = filtered.filter((u) => (u.utm_source || "").toLowerCase().includes(srcQuery));
  }
  if (hasUtmMediumFilter) {
    const medQuery = utm_medium.trim().toLowerCase();
    filtered = filtered.filter((u) => (u.utm_medium || "").toLowerCase().includes(medQuery));
  }
  if (hasUtmCampaignFilter) {
    const campQuery = utm_campaign.trim().toLowerCase();
    filtered = filtered.filter((u) => (u.utm_campaign || "").toLowerCase().includes(campQuery));
  }

  filtered.sort((a, b) => {
    const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
    const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
    return dateB - dateA;
  });

  const total = filtered.length;
  const from = (page - 1) * limit;
  const paginatedData = filtered.slice(from, from + limit);

  return {
    data: paginatedData,
    total,
    page,
    limit,
    total_pages: Math.ceil(total / limit),
  };
}

export async function fetchUserByIdFromSupabase(id) {
  // Primary: Call Supabase RPC function get_user_details_by_id
  try {
    const { data, error } = await supabase.rpc("get_user_details_by_id", {
      p_user_id: id,
    });

    if (error) {
      console.warn("Supabase RPC get_user_details_by_id error, falling back to direct table query:", error.message);
      throw error;
    }

    if (data && typeof data === "object") {
      if (data.current_stage === undefined || data.is_phone_verified === undefined) {
        const { data: userData } = await supabase
          .from("users")
          .select("current_stage, is_phone_verified")
          .eq("id", id)
          .maybeSingle();
        if (userData) {
          if (data.current_stage === undefined) data.current_stage = userData.current_stage;
          if (data.is_phone_verified === undefined) data.is_phone_verified = userData.is_phone_verified;
        }
      }
      return data;
    }
  } catch (err) {
    // Fallback: Direct table query if RPC is not yet created in Supabase SQL editor
    const { data, error } = await supabase
      .from("users")
      .select(
        `*,
         roles!users_role_id_fkey(name)`
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    return data;
  }
}

export async function updateUserApprovalStatus(id, approval_status) {
  const { data, error } = await supabase
    .from("users")
    .update({ approval_status })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateUserActiveStatus(id, is_active) {
  const { data, error } = await supabase
    .from("users")
    .update({ is_active })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateUserEmailVerifiedStatus(id, is_email_verified) {
  const { data, error } = await supabase
    .from("users")
    .update({ is_email_verified })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateUserPhoneVerifiedStatus(id, is_phone_verified) {
  const { data, error } = await supabase
    .from("users")
    .update({ is_phone_verified })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteUserFromSupabase(id) {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete user.");
  }
}

// ─── Credits ─────────────────────────────────────────────────────────────────

export async function fetchUserCredits(userId) {
  const { data, error } = await supabase
    .from("user_credit_management")
    .select("id, user_id, available_credits, total_credits, created_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data; // null if no record yet
}

/**
 * Fetch credits for multiple user IDs at once (for table display).
 */
export async function fetchCreditsByUserIds(userIds = []) {
  if (!userIds || !userIds.length) return [];

  // Batch in chunks of 50 to prevent HTTP GET URL length limit errors (HTTP 414 / PostgREST limits)
  const CHUNK_SIZE = 50;
  const results = [];

  for (let i = 0; i < userIds.length; i += CHUNK_SIZE) {
    const chunk = userIds.slice(i, i + CHUNK_SIZE);
    const { data, error } = await supabase
      .from("user_credit_management")
      .select("user_id, available_credits, total_credits")
      .in("user_id", chunk);

    if (error) throw error;
    if (data) results.push(...data);
  }

  return results;
}

/**
 * Add credits to a user via the backend API.
 * POST /users/:id/credits  { amount, description }
 */
export async function addCreditsToUser(userId, amount, description = null) {
  const res = await addUserCredits(userId, { amount, description });
  // normalise response — backend may return the credit record or the user object
  return res.data?.data || res.data;
}

// ─── Role Assignment ──────────────────────────────────────────────────────────

export async function assignRoleToUser(userId, roleId) {
  const { data, error } = await supabase
    .from("users")
    .update({ role_id: roleId })
    .eq("id", userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Fetch all users sorted by first name to populate selection lists
 */
export async function fetchUsersForSelect(search = "") {
  try {
    let query = supabase
      .from("users")
      .select("id, first_name, last_name, email");

    if (search && search.trim() !== "") {
      const term = search.trim();
      const parts = term.split(/\s+/).filter(Boolean);

      if (parts.length > 1) {
        // Multi-word search (e.g. "Mohit Santwani")
        const p1 = parts[0];
        const p2 = parts.slice(1).join(" ");
        query = query.or(
          `and(first_name.ilike.%${p1}%,last_name.ilike.%${p2}%),` +
          `and(first_name.ilike.%${p2}%,last_name.ilike.%${p1}%),` +
          `first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%`
        );
      } else {
        query = query.or(
          `first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%`
        );
      }
    }

    const { data, error } = await query.order("first_name", { ascending: true });
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn("fetchUsersForSelect query error, falling back to full user list:", err.message);
    const { data: fallbackData } = await supabase
      .from("users")
      .select("id, first_name, last_name, email")
      .order("first_name", { ascending: true });
    return fallbackData || [];
  }
}

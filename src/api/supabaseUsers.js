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
  utm_id = "",
  utm_term = "",
  utm_content = "",
  region = "",
} = {}) {
  const effectiveCountry = country_code || country || "";
  const hasNumeric = Boolean(numeric_field);
  const hasCreditUtilization = Boolean(credit_utilization && credit_utilization !== "all");
  const hasLoginBonus = Boolean(login_bonus && login_bonus !== "all");
  const hasUtmFilter = Boolean(
    utm_source || utm_medium || utm_campaign || utm_id || utm_term || utm_content
  );
  const hasRegionFilter = Boolean(region && region !== "all");

  // Route to fallbackTableFetchUsers for guaranteed filtering when any complex or client-filtered criteria is active
  if (
    (email_verified && email_verified !== "all") ||
    (effectiveCountry && effectiveCountry !== "all") ||
    Boolean(start_date) ||
    Boolean(end_date) ||
    hasNumeric ||
    hasCreditUtilization ||
    hasLoginBonus ||
    hasUtmFilter ||
    hasRegionFilter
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
      utm_id,
      utm_term,
      utm_content,
      region,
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
      p_num_value: numeric_value !== "" && numeric_value !== undefined ? Number(numeric_value) : (numeric_field ? 0 : null),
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
      // Enrich current_stage, is_phone_verified, phone_number, country & UTM fields from users table if RPC response does not return them
      if (
        userList.length > 0 &&
        (userList[0].current_stage === undefined ||
          userList[0].is_phone_verified === undefined ||
          userList[0].phone_number === undefined ||
          userList[0].utm_id === undefined ||
          userList[0].utm_term === undefined ||
          userList[0].utm_content === undefined)
      ) {
        const userIds = userList.map((u) => u.id).filter(Boolean);
        if (userIds.length > 0) {
          const { data: enrichedRows } = await supabase
            .from("users")
            .select("id, current_stage, is_phone_verified, phone_number, utm_id, utm_term, utm_content")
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
                u.country = null;
              }
              if (u.utm_id === undefined) {
                u.utm_id = enrichMap[u.id]?.utm_id ?? null;
              }
              if (u.utm_term === undefined) {
                u.utm_term = enrichMap[u.id]?.utm_term ?? null;
              }
              if (u.utm_content === undefined) {
                u.utm_content = enrichMap[u.id]?.utm_content ?? null;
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
      utm_id,
      utm_term,
      utm_content,
      region,
    });
  }
}

let cachedUserRoleId = null;
async function getUserRoleId() {
  if (cachedUserRoleId) return cachedUserRoleId;
  try {
    const { data, error } = await supabase
      .from("roles")
      .select("id")
      .ilike("name", "user")
      .maybeSingle();
    if (error) {
      console.warn("Could not fetch user role id:", error.message);
    }
    if (data?.id) {
      cachedUserRoleId = data.id;
      return cachedUserRoleId;
    }
  } catch (e) {
    console.error("Error fetching user role id:", e);
  }
  return null;
}

function normalizeYear(y) {
  if (y >= 1000) return y;
  if (y >= 0 && y < 100) {
    return y < 70 ? 2000 + y : 1900 + y;
  }
  return y;
}

export function parseAnyDate(input) {
  if (!input) return null;

  if (input instanceof Date) {
    if (isNaN(input.getTime())) return null;
    return {
      year: input.getFullYear(),
      month: input.getMonth() + 1,
      day: input.getDate(),
    };
  }

  if (typeof input === "number") {
    const ts = input < 1e11 ? input * 1000 : input;
    const d = new Date(ts);
    if (!isNaN(d.getTime())) {
      return {
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        day: d.getDate(),
      };
    }
    return null;
  }

  const str = String(input).trim();
  if (!str) return null;

  if (/^\d{10,13}$/.test(str)) {
    const ts = Number(str) < 1e11 ? Number(str) * 1000 : Number(str);
    const d = new Date(ts);
    if (!isNaN(d.getTime())) {
      return {
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        day: d.getDate(),
      };
    }
  }

  if (str.includes("T")) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return {
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        day: d.getDate(),
      };
    }
  }

  const parts = str.split(/[-/.\s]+/).filter(Boolean);
  if (parts.length >= 3) {
    const p0 = Number(parts[0]);
    const p1 = Number(parts[1]);
    const p2 = Number(parts[2]);

    if (!isNaN(p0) && !isNaN(p1) && !isNaN(p2)) {
      // Format: YYYY-MM-DD or YYYY/MM/DD
      if (parts[0].length === 4 || p0 > 1000) {
        return { year: p0, month: p1, day: p2 };
      }

      // Format: MM-DD-YY, MM DD YY, MM/DD/YY, DD-MM-YY, DD-MM-YYYY, etc.
      const year = normalizeYear(p2);

      // If p0 > 12 -> must be DD-MM-YY (e.g. 25-11-26)
      if (p0 > 12 && p1 <= 12) {
        return { year, month: p1, day: p0 };
      }
      // If p1 > 12 -> must be MM-DD-YY (e.g. 11-25-26)
      if (p1 > 12 && p0 <= 12) {
        return { year, month: p0, day: p1 };
      }

      // When both p0 <= 12 and p1 <= 12 (e.g. 11 04 26):
      const currentMonth = new Date().getMonth() + 1;
      if (p0 === currentMonth && p1 !== currentMonth) {
        return { year, month: p0, day: p1 }; // MM DD YY
      }
      if (p1 === currentMonth && p0 !== currentMonth) {
        return { year, month: p1, day: p0 }; // DD MM YY
      }

      // If space-separated ("MM DD YY")
      if (str.includes(" ") && !str.includes("-") && !str.includes("/")) {
        return { year, month: p0, day: p1 }; // MM DD YY
      }

      return { year, month: p1, day: p0 };
    }
  }

  const native = new Date(str);
  if (!isNaN(native.getTime())) {
    return {
      year: native.getFullYear(),
      month: native.getMonth() + 1,
      day: native.getDate(),
    };
  }

  return null;
}

function getStartDateISO(dateInput) {
  const p = parseAnyDate(dateInput);
  if (!p) return null;
  const d = new Date(p.year, p.month - 1, p.day, 0, 0, 0, 0);
  return d.toISOString();
}

function getEndDateISO(dateInput) {
  const p = parseAnyDate(dateInput);
  if (!p) return null;
  const d = new Date(p.year, p.month - 1, p.day, 23, 59, 59, 999);
  return d.toISOString();
}

function applySearchFilter(query, search) {
  if (!search || !search.trim()) return query;
  const term = search.trim();
  const parts = term.split(/\s+/).filter(Boolean);
  if (parts.length > 1) {
    const p1 = parts[0];
    const p2 = parts.slice(1).join(" ");
    return query.or(
      `and(first_name.ilike.%${p1}%,last_name.ilike.%${p2}%),` +
      `and(first_name.ilike.%${p2}%,last_name.ilike.%${p1}%),` +
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,phone_number.ilike.%${term}%`
    );
  }
  return query.or(
    `first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%,phone_number.ilike.%${term}%`
  );
}

function applyDateFilter(query, start_date, end_date) {
  if (start_date && String(start_date).trim()) {
    const startISO = getStartDateISO(start_date);
    if (startISO) {
      query = query.gte("created_at", startISO);
    }
  }
  if (end_date && String(end_date).trim()) {
    const endISO = getEndDateISO(end_date);
    if (endISO) {
      query = query.lte("created_at", endISO);
    }
  }
  return query;
}

function applyEmailVerifiedFilter(query, email_verified) {
  if (email_verified && email_verified !== "all") {
    if (email_verified === "verified") {
      return query.eq("is_email_verified", true);
    } else {
      return query.or("is_email_verified.is.null,is_email_verified.eq.false");
    }
  }
  return query;
}

function applyCountryFilter(query, targetCountry) {
  if (targetCountry && targetCountry !== "all") {
    const cleanDigits = targetCountry.replace(/[^\d]/g, "");
    if (cleanDigits) {
      return query.or(`phone_number.like.${targetCountry}%,phone_number.like.+${cleanDigits}%,phone_number.like.${cleanDigits}%`);
    }
  }
  return query;
}

function applyRegionFilter(query, region) {
  if (region && region.trim() && region !== "all") {
    return query.ilike("region", region.trim());
  }
  return query;
}

function applyUtmFilters(query, utm_source, utm_medium, utm_campaign, utm_id, utm_term, utm_content) {
  if (utm_source && utm_source.trim()) {
    query = query.ilike("utm_source", `%${utm_source.trim()}%`);
  }
  if (utm_medium && utm_medium.trim()) {
    query = query.ilike("utm_medium", `%${utm_medium.trim()}%`);
  }
  if (utm_campaign && utm_campaign.trim()) {
    query = query.ilike("utm_campaign", `%${utm_campaign.trim()}%`);
  }
  if (utm_id && utm_id.trim()) {
    query = query.ilike("utm_id", `%${utm_id.trim()}%`);
  }
  if (utm_term && utm_term.trim()) {
    query = query.ilike("utm_term", `%${utm_term.trim()}%`);
  }
  if (utm_content && utm_content.trim()) {
    query = query.ilike("utm_content", `%${utm_content.trim()}%`);
  }
  return query;
}

/**
 * Fallback table fetcher if RPC function is not yet created in SQL Editor
 */
/**
 * Helper to fetch rows from a Supabase query builder, handling chunked pagination
 * when requesting more than PostgREST's 1,000 max-rows limit per response.
 */
async function fetchAllRowsInRange(queryBuilder, from = 0, to = 9999) {
  const CHUNK_SIZE = 1000;
  const targetCount = to - from + 1;

  if (targetCount <= CHUNK_SIZE) {
    const { data, count, error } = await queryBuilder.range(from, to);
    if (error) throw error;
    return { data: data || [], count: count ?? (data || []).length };
  }

  let allData = [];
  let currentFrom = from;
  let exactTotalCount = 0;

  while (currentFrom <= to) {
    const currentTo = Math.min(currentFrom + CHUNK_SIZE - 1, to);
    const { data: chunk, count: chunkCount, error } = await queryBuilder.range(currentFrom, currentTo);
    if (error) throw error;

    if (chunkCount !== undefined && exactTotalCount === 0) {
      exactTotalCount = chunkCount;
    }

    if (!chunk || chunk.length === 0) break;
    allData.push(...chunk);

    if (exactTotalCount > 0 && allData.length >= exactTotalCount) break;
    if (chunk.length < CHUNK_SIZE) break;

    currentFrom += CHUNK_SIZE;
  }

  return {
    data: allData,
    count: exactTotalCount || allData.length,
  };
}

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
  utm_id = "",
  utm_term = "",
  utm_content = "",
  region = "",
} = {}) {
  const userRoleId = await getUserRoleId();

  let usersQuery = supabase.from("users").select(`
    *,
    roles!users_role_id_fkey(name)
  `, { count: "exact" });

  if (role_id && role_id !== "all") {
    usersQuery = usersQuery.eq("role_id", role_id);
  } else if (userRoleId) {
    usersQuery = usersQuery.eq("role_id", userRoleId);
  }

  const effectiveCountry = country_code || country;
  usersQuery = applyDateFilter(usersQuery, start_date, end_date);
  usersQuery = applyEmailVerifiedFilter(usersQuery, email_verified);
  usersQuery = applyCountryFilter(usersQuery, effectiveCountry);
  usersQuery = applyRegionFilter(usersQuery, region);
  usersQuery = applyUtmFilters(usersQuery, utm_source, utm_medium, utm_campaign, utm_id, utm_term, utm_content);
  usersQuery = applySearchFilter(usersQuery, search);

  const hasUtilizationFilter = credit_utilization && credit_utilization !== "all";
  const hasLoginBonusFilter = login_bonus && login_bonus !== "all";
  const hasNumericFilter = Boolean(numeric_field);
  const needsCreditFiltering = hasUtilizationFilter || hasLoginBonusFilter || hasNumericFilter;

  if (!needsCreditFiltering) {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data: users, count } = await fetchAllRowsInRange(
      usersQuery.order("created_at", { ascending: false }),
      from,
      to
    );

    const userList = users || [];

    if (userList.length > 0) {
      const userIds = userList.map((u) => u.id).filter(Boolean);
      const creditsData = await fetchCreditsByUserIds(userIds);
      const creditsMap = {};
      creditsData.forEach((r) => {
        creditsMap[r.user_id] = {
          available: r.available_credits ?? 0,
          total: r.total_credits ?? 0,
        };
      });
      userList.forEach((u) => {
        const c = creditsMap[u.id] || { available: 0, total: 0 };
        u.available_credits = c.available;
        u.total_credits = c.total;
        u.used_credits = Math.max(0, c.total - c.available);
      });
    }

    return {
      data: userList,
      total: count || 0,
      page,
      limit,
      total_pages: Math.ceil((count || 0) / limit) || 1,
    };
  }

  // Credit or numeric filters path
  const [usersRes, creditsRes, historyRes, depositHistoryRes, lotsHistoryRes] = await Promise.all([
    fetchAllRowsInRange(usersQuery.order("created_at", { ascending: false }), 0, 49999),
    fetchAllRowsInRange(supabase.from("user_credit_management").select("user_id, available_credits, total_credits"), 0, 49999),
    supabase
      .from("credit_history")
      .select("user_id, amount")
      .eq("transaction_type", "add")
      .or("description.ilike.%Newera%,description.ilike.%popup%,description.ilike.%Automatic credits awarded%,description.ilike.%Automatic credits%")
      .range(0, 49999),
    supabase
      .from("credit_history")
      .select("user_id")
      .eq("transaction_type", "add")
      .ilike("description", "%deposit%")
      .range(0, 49999),
    supabase
      .from("credit_history")
      .select("user_id")
      .eq("transaction_type", "add")
      .or("description.ilike.%lot%,description.ilike.%lots%")
      .range(0, 49999)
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
    const rawVal = numeric_value !== "" && numeric_value !== undefined ? numeric_value : 0;
    const X = Number(rawVal);
    if (!isNaN(X)) {
      filtered = filtered.filter((u) => {
        const info = creditsMap[u.id] || { available: 0, total: 0 };
        let val = 0;
        if (numeric_field === "remaining") val = info.available;
        if (numeric_field === "total") val = info.total;
        if (numeric_field === "used") val = Math.max(0, info.total - info.available);

        const op = numeric_operator || "gt";
        if (op === "gt") return val > X;
        if (op === "gte") return val >= X;
        if (op === "lt") return val < X;
        if (op === "lte") return val <= X;
        if (op === "eq") return val === X;
        return true;
      });
    }
  }

  filtered.sort((a, b) => {
    const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
    const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
    return dateB - dateA;
  });

  const total = filtered.length;
  const from = (page - 1) * limit;
  const paginatedData = filtered.slice(from, from + limit);

  paginatedData.forEach((u) => {
    const c = creditsMap[u.id] || { available: 0, total: 0 };
    u.available_credits = c.available;
    u.total_credits = c.total;
    u.used_credits = Math.max(0, c.total - c.available);
  });

  return {
    data: paginatedData,
    total,
    page,
    limit,
    total_pages: Math.ceil(total / limit) || 1,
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
      if (
        data.current_stage === undefined ||
        data.is_phone_verified === undefined ||
        data.utm_id === undefined ||
        data.utm_term === undefined ||
        data.utm_content === undefined
      ) {
        const { data: userData } = await supabase
          .from("users")
          .select("current_stage, is_phone_verified, utm_id, utm_term, utm_content")
          .eq("id", id)
          .maybeSingle();
        if (userData) {
          if (data.current_stage === undefined) data.current_stage = userData.current_stage;
          if (data.is_phone_verified === undefined) data.is_phone_verified = userData.is_phone_verified;
          if (data.utm_id === undefined) data.utm_id = userData.utm_id;
          if (data.utm_term === undefined) data.utm_term = userData.utm_term;
          if (data.utm_content === undefined) data.utm_content = userData.utm_content;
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

export async function fetchUserUtmFilterOptions() {
  const userRoleId = await getUserRoleId();

  let query = supabase
    .from("users")
    .select("utm_source, utm_medium, utm_campaign")
    .or("utm_source.not.is.null,utm_medium.not.is.null,utm_campaign.not.is.null");

  if (userRoleId) {
    query = query.eq("role_id", userRoleId);
  }

  const { data } = await fetchAllRowsInRange(query, 0, 49999);

  const collectDistinct = (field) => {
    const seen = new Map();
    (data || []).forEach((row) => {
      const raw = typeof row?.[field] === "string" ? row[field].trim() : "";
      if (!raw) return;
      const key = raw.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, raw);
      }
    });
    return Array.from(seen.values()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" })
    );
  };

  return {
    sources: collectDistinct("utm_source"),
    mediums: collectDistinct("utm_medium"),
    campaigns: collectDistinct("utm_campaign"),
  };
}

export async function fetchUserRegionOptions() {
  const userRoleId = await getUserRoleId();

  let query = supabase
    .from("users")
    .select("region")
    .not("region", "is", null);

  if (userRoleId) {
    query = query.eq("role_id", userRoleId);
  }

  const { data } = await fetchAllRowsInRange(query, 0, 49999);

  const seen = new Map();
  (data || []).forEach((row) => {
    const raw = typeof row?.region === "string" ? row.region.trim() : "";
    if (!raw) return;
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, raw);
    }
  });

  return Array.from(seen.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: "base" })
  );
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

  const CHUNK_SIZE = 100;
  const promises = [];

  for (let i = 0; i < userIds.length; i += CHUNK_SIZE) {
    const chunk = userIds.slice(i, i + CHUNK_SIZE);
    promises.push(
      supabase
        .from("user_credit_management")
        .select("user_id, available_credits, total_credits")
        .in("user_id", chunk)
    );
  }

  const responses = await Promise.all(promises);
  const results = [];
  for (const res of responses) {
    if (res.error) throw res.error;
    if (res.data) results.push(...res.data);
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

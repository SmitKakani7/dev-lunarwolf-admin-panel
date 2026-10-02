import { supabase } from "@/lib/supabaseClient";
import axios from "axios";

/**
 * Fetch paginated, searchable, and filtered white-label inquiries
 */
export async function fetchWhiteLabelInquiries({
  page = 1,
  limit = 10,
  search = "",
  status = "",
  businessType = "",
  activeUsers = "",
} = {}) {
  // 1. Try server-side admin API route (bypasses RLS)
  try {
    const params = new URLSearchParams();
    if (page) params.append("page", page);
    if (limit) params.append("limit", limit);
    if (search) params.append("search", search.trim());
    if (status) params.append("status", status);
    if (businessType) params.append("businessType", businessType);
    if (activeUsers) params.append("activeUsers", activeUsers);

    const res = await axios.get(`/api/admin/white-label-inquiries?${params.toString()}`);
    if (res.data) {
      return {
        data: res.data.data || [],
        total: res.data.total || 0,
        page: res.data.page || page,
        limit: res.data.limit || limit,
        total_pages: res.data.total_pages || 0,
      };
    }
  } catch (apiErr) {
    console.warn("API route failed, trying direct client Supabase query:", apiErr?.message);
  }

  // 2. Fallback to client-side supabase query
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("white_label_inquiries")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `company_name.ilike.${term},full_name.ilike.${term},phone.ilike.${term},country.ilike.${term},website.ilike.${term}`
    );
  }

  if (status) {
    query = query.eq("status", status);
  }

  if (businessType) {
    query = query.eq("business_type", businessType);
  }

  if (activeUsers) {
    query = query.eq("active_users", activeUsers);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    data: data || [],
    total: count || 0,
    page,
    limit,
    total_pages: Math.ceil((count || 0) / limit),
  };
}

/**
 * Fetch metrics / dashboard stats for white-label inquiries
 */
export async function fetchWhiteLabelMetrics() {
  // 1. Try server-side API route
  try {
    const res = await axios.get("/api/admin/white-label-inquiries?metrics=true");
    if (res.data && typeof res.data.total === "number") {
      return res.data;
    }
  } catch (apiErr) {
    console.warn("API metrics route failed, fallback to client query:", apiErr?.message);
  }

  // 2. Fallback to client query
  try {
    const { data, error } = await supabase
      .from("white_label_inquiries")
      .select("id, status, active_users");

    if (error) throw error;

    const list = data || [];
    const total = list.length;
    const unread = list.filter((i) => !i.status || i.status === "unread" || i.status === "pending").length;
    const inDiscussion = list.filter((i) => i.status === "in_discussion").length;
    const highValue = list.filter((i) => {
      const users = (i.active_users || "").toLowerCase();
      return (
        users.includes("50,000") ||
        users.includes("10,000") ||
        users.includes("50000") ||
        users.includes("10000")
      );
    }).length;

    return {
      total,
      unread,
      inDiscussion,
      highValue,
    };
  } catch (err) {
    console.error("Error fetching white label metrics:", err);
    return {
      total: 0,
      unread: 0,
      inDiscussion: 0,
      highValue: 0,
    };
  }
}

/**
 * Fetch all records matching the filters for export
 */
export async function fetchAllWhiteLabelInquiriesForExport({
  search = "",
  status = "",
  businessType = "",
  activeUsers = "",
} = {}) {
  // 1. Try server-side API route
  try {
    const params = new URLSearchParams();
    params.append("export", "true");
    if (search) params.append("search", search.trim());
    if (status) params.append("status", status);
    if (businessType) params.append("businessType", businessType);
    if (activeUsers) params.append("activeUsers", activeUsers);

    const res = await axios.get(`/api/admin/white-label-inquiries?${params.toString()}`);
    if (Array.isArray(res.data)) {
      return res.data;
    }
  } catch (apiErr) {
    console.warn("API export route failed, fallback to client query:", apiErr?.message);
  }

  // 2. Fallback to client query
  let query = supabase
    .from("white_label_inquiries")
    .select("*")
    .order("created_at", { ascending: false });

  if (search) {
    const term = `%${search.trim()}%`;
    query = query.or(
      `company_name.ilike.${term},full_name.ilike.${term},phone.ilike.${term},country.ilike.${term},website.ilike.${term}`
    );
  }

  if (status) {
    query = query.eq("status", status);
  }

  if (businessType) {
    query = query.eq("business_type", businessType);
  }

  if (activeUsers) {
    query = query.eq("active_users", activeUsers);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

/**
 * Update status of an inquiry
 */
export async function updateWhiteLabelStatus(id, status) {
  // 1. Try server-side API
  try {
    const res = await axios.patch(`/api/admin/white-label-inquiries/${id}`, { status });
    if (res.data) return res.data;
  } catch (apiErr) {
    console.warn("API patch status failed, fallback to client query:", apiErr?.message);
  }

  // 2. Fallback to client query
  const { data, error } = await supabase
    .from("white_label_inquiries")
    .update({ status })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update admin meeting notes / logs for an inquiry
 */
export async function updateWhiteLabelNotes(id, admin_notes) {
  // 1. Try server-side API
  try {
    const res = await axios.patch(`/api/admin/white-label-inquiries/${id}`, { admin_notes });
    if (res.data) return res.data;
  } catch (apiErr) {
    console.warn("API patch notes failed, fallback to client query:", apiErr?.message);
  }

  // 2. Fallback to client query
  const { data, error } = await supabase
    .from("white_label_inquiries")
    .update({ admin_notes })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.warn("Update admin notes warning:", error.message);
    throw error;
  }
  return data;
}

/**
 * Update any inquiry fields
 */
export async function updateWhiteLabelInquiry(id, updates) {
  try {
    const res = await axios.patch(`/api/admin/white-label-inquiries/${id}`, updates);
    if (res.data) return res.data;
  } catch (apiErr) {
    console.warn("API patch inquiry failed, fallback to client query:", apiErr?.message);
  }

  const { data, error } = await supabase
    .from("white_label_inquiries")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/**
 * Delete an inquiry
 */
export async function deleteWhiteLabelInquiry(id) {
  try {
    const res = await axios.delete(`/api/admin/white-label-inquiries/${id}`);
    if (res.data?.success) return true;
  } catch (apiErr) {
    console.warn("API delete failed, fallback to client query:", apiErr?.message);
  }

  const { error } = await supabase
    .from("white_label_inquiries")
    .delete()
    .eq("id", id);

  if (error) throw error;
  return true;
}

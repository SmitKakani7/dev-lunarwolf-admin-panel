import { supabase } from "@/lib/supabaseClient";

export async function fetchContactInquiries({ page = 1, limit = 10, search = "", status = "" } = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("contact_inquiries")
    .select("id, name, email, country, phone, message, status, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search) {
    const term = `%${search.trim()}%`;
    query = query.or(`name.ilike.${term},email.ilike.${term},phone.ilike.${term},country.ilike.${term}`);
  }

  if (status) {
    query = query.eq("status", status);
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

export async function updateInquiryStatus(id, status) {
  const { data, error } = await supabase
    .from("contact_inquiries")
    .update({ status })
    .eq("id", id)
    .select("id, name, email, country, phone, message, status, created_at")
    .single();

  if (error) throw error;
  return data;
}

export async function deleteContactInquiry(id) {
  const { error } = await supabase
    .from("contact_inquiries")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

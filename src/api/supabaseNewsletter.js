import { supabase } from "@/lib/supabaseClient";

export async function fetchSubscribers({ page = 1, limit = 10, search = "" } = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("newsletter_subscribers")
    .select("id, email, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search) {
    query = query.ilike("email", `%${search.trim()}%`);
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

export async function createSubscriber({ email }) {
  const trimmed = email?.trim().toLowerCase();
  if (!trimmed) throw new Error("Email is required");

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .insert([{ email: trimmed }])
    .select("id, email, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(`"${trimmed}" is already subscribed.`);
    }
    throw error;
  }
  return data;
}

export async function updateSubscriber(id, { email }) {
  const trimmed = email?.trim().toLowerCase();
  if (!trimmed) throw new Error("Email is required");

  const { data, error } = await supabase
    .from("newsletter_subscribers")
    .update({ email: trimmed })
    .eq("id", id)
    .select("id, email, created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(`"${trimmed}" is already subscribed.`);
    }
    throw error;
  }
  return data;
}

export async function deleteSubscriber(id) {
  const { error } = await supabase
    .from("newsletter_subscribers")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

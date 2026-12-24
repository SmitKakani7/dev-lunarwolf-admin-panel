import { supabase } from "@/lib/supabaseClient";

/**
 * Fetch all bot indicators (for admin - includes active and inactive)
 */
export async function fetchIndicators(params = {}) {
  try {
    const query = new URLSearchParams();
    if (params.category && params.category !== "ALL") query.append("category", params.category);
    if (params.status && params.status !== "ALL") query.append("status", params.status);
    if (params.search && params.search.trim()) query.append("search", params.search.trim());

    const queryString = query.toString() ? `?${query.toString()}` : "";
    const res = await fetch(`/api/v1/admin/indicators${queryString}`, {
      cache: "no-store",
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        return json.data;
      }
    }
  } catch (err) {
    console.warn("fetchIndicators API route failed, trying direct Supabase client:", err.message);
  }

  // Fallback to client query
  let query = supabase
    .from("bot_indicators")
    .select("*")
    .order("sort_order", { ascending: true });

  if (params.category && params.category !== "ALL") {
    query = query.eq("category", params.category);
  }
  if (params.status === "active") {
    query = query.eq("is_active", true);
  } else if (params.status === "inactive") {
    query = query.eq("is_active", false);
  }

  const { data, error } = await query;
  if (error) {
    console.error("fetchIndicators direct error:", error);
    throw error;
  }
  return data || [];
}

/**
 * Fetch single indicator by ID
 */
export async function fetchIndicatorById(id) {
  if (!id) throw new Error("Indicator ID is required");

  try {
    const res = await fetch(`/api/v1/admin/indicators/${id}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) return json.data;
    }
  } catch (err) {
    console.warn(`fetchIndicatorById API route failed for ${id}:`, err.message);
  }

  const { data, error } = await supabase
    .from("bot_indicators")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Create a new indicator
 */
export async function createIndicator(payload) {
  const res = await fetch("/api/v1/admin/indicators", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Failed to create indicator");
  }
  return json.data;
}

/**
 * Update existing indicator
 */
export async function updateIndicator(id, payload) {
  if (!id) throw new Error("Indicator ID is required");

  const res = await fetch(`/api/v1/admin/indicators/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Failed to update indicator");
  }
  return json.data;
}

/**
 * Toggle active/inactive status
 */
export async function toggleIndicatorStatus(id, isActive) {
  if (!id) throw new Error("Indicator ID is required");

  const res = await fetch(`/api/v1/admin/indicators/${id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ is_active: Boolean(isActive) }),
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Failed to toggle indicator status");
  }
  return json.data;
}

/**
 * Delete indicator by ID
 */
export async function deleteIndicator(id) {
  if (!id) throw new Error("Indicator ID is required");

  const res = await fetch(`/api/v1/admin/indicators/${id}`, {
    method: "DELETE",
  });

  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new Error(json.error || "Failed to delete indicator");
  }
  return true;
}

/**
 * Batch update sort order for reordering
 */
export async function updateIndicatorsOrder(orderedItems) {
  // orderedItems is array of { id, sort_order }
  const promises = orderedItems.map((item, index) =>
    updateIndicator(item.id, { sort_order: index + 1 })
  );
  return Promise.all(promises);
}

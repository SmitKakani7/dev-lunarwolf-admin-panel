import { supabase } from "@/lib/supabaseClient";

/**
 * Fetch all subscription plans from Supabase table `subscription_plans` ordered by `display_order`
 */
export async function fetchSubscriptionPlans() {
  const { data, error } = await supabase
    .from("subscription_plans")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) {
    console.error("fetchSubscriptionPlans error:", error);
    throw error;
  }

  return data || [];
}

/**
 * Fetch a single subscription plan by ID
 */
export async function fetchSubscriptionPlanById(id) {
  if (!id) throw new Error("Plan ID is required");

  const { data, error } = await supabase
    .from("subscription_plans")
    .select("*")
    .eq("id", id)
    .single();

  if (error) {
    console.error(`fetchSubscriptionPlanById error for id ${id}:`, error);
    throw error;
  }

  return data;
}

/**
 * Helper to sanitize and format plan payload before DB insert/update
 */
function formatPlanPayload(planData) {
  const rawId = planData.id || planData.name || `plan_${Date.now()}`;
  const sanitizedId = String(rawId)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "");

  if (!sanitizedId) {
    throw new Error("Plan ID (slug) is required and must contain valid characters");
  }
  if (!planData.name || !planData.name.trim()) {
    throw new Error("English Name is required");
  }
  if (planData.price === undefined || planData.price === null || isNaN(Number(planData.price))) {
    throw new Error("Valid price is required");
  }
  if (planData.credits === undefined || planData.credits === null || isNaN(Number(planData.credits))) {
    throw new Error("Valid credits amount is required");
  }
  if (!planData.validity || !planData.validity.trim()) {
    throw new Error("English Validity string is required (e.g. Valid 1 Month)");
  }

  // Filter out blank feature strings
  const features = Array.isArray(planData.features)
    ? planData.features.map((f) => String(f).trim()).filter(Boolean)
    : [];
  const features_ar = Array.isArray(planData.features_ar)
    ? planData.features_ar.map((f) => String(f).trim()).filter(Boolean)
    : [];
  const features_ph = Array.isArray(planData.features_ph)
    ? planData.features_ph.map((f) => String(f).trim()).filter(Boolean)
    : [];

  return {
    id: sanitizedId,
    name: planData.name.trim(),
    name_ar: planData.name_ar ? planData.name_ar.trim() : null,
    name_ph: planData.name_ph ? planData.name_ph.trim() : null,
    description: planData.description ? planData.description.trim() : null,
    description_ar: planData.description_ar ? planData.description_ar.trim() : null,
    description_ph: planData.description_ph ? planData.description_ph.trim() : null,
    price: Number(planData.price),
    currency: (planData.currency || "$").trim(),
    credits: Number(planData.credits),
    validity: planData.validity.trim(),
    validity_ar: planData.validity_ar ? planData.validity_ar.trim() : null,
    validity_ph: planData.validity_ph ? planData.validity_ph.trim() : null,
    features,
    features_ar,
    features_ph,
    badge: planData.badge ? planData.badge.trim() : null,
    badge_ar: planData.badge_ar ? planData.badge_ar.trim() : null,
    badge_ph: planData.badge_ph ? planData.badge_ph.trim() : null,
    is_best_value: Boolean(planData.is_best_value),
    is_featured: Boolean(planData.is_featured),
    display_order: Number(planData.display_order) || 1,
    is_active: planData.is_active !== undefined ? Boolean(planData.is_active) : true,
  };
}

/**
 * Create a new subscription plan
 */
export async function createSubscriptionPlan(planData) {
  const payload = formatPlanPayload(planData);

  const { data, error } = await supabase
    .from("subscription_plans")
    .insert([payload])
    .select("*")
    .single();

  if (error) {
    if (error.code === "23505") {
      throw new Error(`Plan with ID "${payload.id}" already exists. Please choose another ID.`);
    }
    console.error("createSubscriptionPlan error:", error);
    throw error;
  }

  return data;
}

/**
 * Update an existing subscription plan by ID
 */
export async function updateSubscriptionPlan(id, planData) {
  if (!id) throw new Error("Plan ID is required for update");
  const payload = formatPlanPayload({ ...planData, id });

  try {
    const res = await fetch(`/api/admin/subscription-plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && !data.error) return data;
    }
  } catch (err) {
    console.warn("API route PATCH failed, trying direct Supabase client:", err.message);
  }

  const { data, error } = await supabase
    .from("subscription_plans")
    .update(payload)
    .eq("id", id)
    .select("*");

  if (error) {
    console.error(`updateSubscriptionPlan error for id ${id}:`, error);
    throw error;
  }

  return data?.[0] || payload;
}

/**
 * Inline toggle `is_active` status for a plan
 */
export async function togglePlanActiveStatus(id, isActive) {
  if (!id) throw new Error("Plan ID is required");
  const bodyData = { is_active: Boolean(isActive) };

  try {
    const res = await fetch(`/api/admin/subscription-plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && !data.error) return data;
    }
  } catch (err) {
    console.warn("API route toggle active failed, trying direct Supabase client:", err.message);
  }

  const { data, error } = await supabase
    .from("subscription_plans")
    .update(bodyData)
    .eq("id", id)
    .select("*");

  if (error) {
    console.error(`togglePlanActiveStatus error for id ${id}:`, error);
    throw error;
  }

  return data?.[0] || { id, is_active: Boolean(isActive) };
}

/**
 * Inline toggle `is_best_value` status for a plan
 */
export async function togglePlanBestValueStatus(id, isBestValue) {
  if (!id) throw new Error("Plan ID is required");
  const bodyData = { is_best_value: Boolean(isBestValue) };

  try {
    const res = await fetch(`/api/admin/subscription-plans/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyData),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && !data.error) return data;
    }
  } catch (err) {
    console.warn("API route toggle best value failed, trying direct Supabase client:", err.message);
  }

  const { data, error } = await supabase
    .from("subscription_plans")
    .update(bodyData)
    .eq("id", id)
    .select("*");

  if (error) {
    console.error(`togglePlanBestValueStatus error for id ${id}:`, error);
    throw error;
  }

  return data?.[0] || { id, is_best_value: Boolean(isBestValue) };
}

/**
 * Delete a subscription plan by ID
 */
export async function deleteSubscriptionPlan(id) {
  if (!id) throw new Error("Plan ID is required");

  try {
    const res = await fetch(`/api/admin/subscription-plans/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      return true;
    }
  } catch (err) {
    console.warn("API route delete failed, trying direct Supabase client:", err.message);
  }

  const { error } = await supabase
    .from("subscription_plans")
    .delete()
    .eq("id", id);

  if (error) {
    console.error(`deleteSubscriptionPlan error for id ${id}:`, error);
    throw error;
  }

  return true;
}

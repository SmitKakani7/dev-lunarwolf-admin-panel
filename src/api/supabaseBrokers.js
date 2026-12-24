import { supabase } from "@/lib/supabaseClient";

/**
 * Fetch list of brokers from Supabase table `brokers` with pagination, search & category filtering
 */
export async function fetchBrokers({ page = 1, limit = 10, search = "", category = "", status = "" } = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("brokers")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (category && category !== "All") {
    query = query.eq("category", category);
  }

  if (status === "active") {
    query = query.eq("is_active", true);
  } else if (status === "inactive") {
    query = query.eq("is_active", false);
  }

  if (search && search.trim()) {
    const q = search.trim();
    query = query.or(`name.ilike.%${q}%,subtitle.ilike.%${q}%,id.ilike.%${q}%`);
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
 * Fetch distinct broker categories dynamically from Supabase
 */
export async function fetchBrokerCategories() {
  try {
    const { data, error } = await supabase
      .from("brokers")
      .select("category")
      .not("category", "is", null);

    if (error) throw error;

    const set = new Set();
    (data || []).forEach((row) => {
      if (row.category && row.category.trim()) {
        set.add(row.category.trim());
      }
    });

    return Array.from(set).sort();
  } catch (err) {
    console.warn("fetchBrokerCategories error:", err.message);
    return [];
  }
}

/**
 * Fetch a single broker by ID
 */
export async function fetchBrokerById(id) {
  if (!id) throw new Error("Broker ID is required");

  const { data, error } = await supabase
    .from("brokers")
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Combined RPC function caller to manage brokers (Create, Update/Edit, Delete) in one single RPC procedure `manage_broker`
 * If RPC function `manage_broker` is not present in Supabase, falls back gracefully to standard table queries.
 */
export async function manageBrokerRPC(action, brokerData = {}) {
  const safeTrim = (v) => (v && typeof v === "string" ? v.trim() : null);

  const payload = {
    id: brokerData.id ? String(brokerData.id).trim().toLowerCase().replace(/\s+/g, "_") : undefined,
    category: safeTrim(brokerData.category) || "Brokers",
    logo: safeTrim(brokerData.logo),
    website_url: safeTrim(brokerData.website_url),
    is_active: brokerData.is_active !== undefined ? Boolean(brokerData.is_active) : true,

    // Multilingual Name & Subtitle
    name: safeTrim(brokerData.name) || "",
    name_ar: safeTrim(brokerData.name_ar),
    name_ph: safeTrim(brokerData.name_ph),
    subtitle: safeTrim(brokerData.subtitle),
    subtitle_ar: safeTrim(brokerData.subtitle_ar),
    subtitle_ph: safeTrim(brokerData.subtitle_ph),

    // Multilingual Description
    description: safeTrim(brokerData.description),
    description_ar: safeTrim(brokerData.description_ar),
    description_ph: safeTrim(brokerData.description_ph),

    // Key Features Lists
    features: Array.isArray(brokerData.features) ? brokerData.features : [],
    features_ar: Array.isArray(brokerData.features_ar) ? brokerData.features_ar : [],
    features_ph: Array.isArray(brokerData.features_ph) ? brokerData.features_ph : [],

    // Highlights List
    highlights: Array.isArray(brokerData.highlights) ? brokerData.highlights : [],
  };

  try {
    const { data, error } = await supabase.rpc("manage_broker", {
      p_action: action,
      p_broker: payload,
    });

    if (!error && data) {
      return data;
    }

    if (error && !error.message?.includes("function") && !error.message?.includes("schema cache")) {
      throw error;
    }
  } catch (err) {
    if (!err.message?.includes("function") && !err.message?.includes("schema cache")) {
      throw err;
    }
  }

  // Direct table fallback if RPC procedure is not executed in Supabase SQL editor yet
  if (action === "delete") {
    if (!payload.id) throw new Error("Broker ID is required for deletion");
    const { error } = await supabase.from("brokers").delete().eq("id", payload.id);
    if (error) throw error;
    return { success: true, action: "delete", id: payload.id };
  } else {
    if (!payload.id || (!payload.name && !payload.name_ar)) {
      throw new Error("Broker ID and Name are required");
    }
    const { data, error } = await supabase.from("brokers").upsert(payload).select("*").single();
    if (error) {
      if (error.code === "23505") {
        throw new Error(`Broker with ID "${payload.id}" already exists.`);
      }
      throw error;
    }
    return data;
  }
}

/**
 * Upsert a broker into Supabase table `brokers` (calls manageBrokerRPC)
 */
export async function upsertBroker(brokerData) {
  return manageBrokerRPC("upsert", brokerData);
}

/**
 * Create a new broker (calls manageBrokerRPC)
 */
export async function createBroker(brokerData) {
  return manageBrokerRPC("create", brokerData);
}

/**
 * Update an existing broker by ID (calls manageBrokerRPC)
 */
export async function updateBroker(id, brokerData) {
  return manageBrokerRPC("update", { ...brokerData, id });
}

/**
 * Delete a broker by ID (calls manageBrokerRPC)
 */
export async function deleteBroker(id) {
  return manageBrokerRPC("delete", { id });
}

/**
 * Inline toggle `is_active` status for a broker
 */
export async function toggleBrokerActive(id, isActive) {
  if (!id) throw new Error("Broker ID is required");
  const bodyData = { is_active: Boolean(isActive) };

  const { data, error } = await supabase
    .from("brokers")
    .update(bodyData)
    .eq("id", id)
    .select("*");

  if (error) {
    console.error(`toggleBrokerActive error for id ${id}:`, error);
    throw error;
  }

  return data?.[0] || { id, is_active: Boolean(isActive) };
}

/**
 * Upload logo image file to Supabase Storage (bucket: 'brokers' or 'public')
 * Falls back to base64 Data URL if bucket is not created or inaccessible
 */
export async function uploadBrokerLogo(file) {
  if (!file) return null;

  try {
    const fileExt = file.name ? file.name.split('.').pop() : 'png';
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
    const filePath = `logos/${fileName}`;

    // Attempt upload to Supabase storage bucket 'brokers'
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from("brokers")
      .upload(filePath, file, { cacheControl: "3600", upsert: true });

    if (!uploadError && uploadData) {
      const { data: urlData } = supabase.storage
        .from("brokers")
        .getPublicUrl(filePath);
      if (urlData && urlData.publicUrl) {
        return urlData.publicUrl;
      }
    }

    // Attempt upload to fallback bucket 'assets' or 'public'
    const { data: fallbackUpload, error: fallbackError } = await supabase.storage
      .from("public")
      .upload(`brokers/${fileName}`, file, { cacheControl: "3600", upsert: true });

    if (!fallbackError && fallbackUpload) {
      const { data: urlData } = supabase.storage
        .from("public")
        .getPublicUrl(`brokers/${fileName}`);
      if (urlData && urlData.publicUrl) {
        return urlData.publicUrl;
      }
    }
  } catch (err) {
    console.warn("Storage upload exception, using Data URL fallback:", err.message);
  }

  // Fallback: Read file as Data URL if bucket is not yet setup in SQL/Dashboard
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

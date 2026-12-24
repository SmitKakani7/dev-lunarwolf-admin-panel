import { supabase } from "@/lib/supabaseClient";

export const DEFAULT_SOCIAL_PLATFORMS = [
  {
    platform: "discord",
    label: "Discord",
    url: "https://discord.gg/uPTwM59wY",
    is_active: true,
    sort_order: 1,
  },
  {
    platform: "youtube",
    label: "YouTube",
    url: "https://www.youtube.com/@LunarWolf_Official",
    is_active: true,
    sort_order: 2,
  },
  {
    platform: "facebook",
    label: "Facebook",
    url: "https://www.facebook.com/profile.php?id=61594721187286",
    is_active: true,
    sort_order: 3,
  },
  {
    platform: "instagram",
    label: "Instagram",
    url: "https://www.instagram.com/lunarwolf_official/",
    is_active: true,
    sort_order: 4,
  },
  {
    platform: "telegram",
    label: "Telegram",
    url: "https://t.me/lunarwolfofficial",
    is_active: true,
    sort_order: 5,
  },
  {
    platform: "x",
    label: "X / Twitter",
    url: "https://x.com/LunarWolf_Official",
    is_active: true,
    sort_order: 6,
  },
  {
    platform: "whatsapp",
    label: "WhatsApp",
    url: "+971 56 884 0900",
    is_active: true,
    sort_order: 7,
  },
  {
    platform: "email",
    label: "EMAIL",
    url: "support@lunarwolf.ai | Average response time: < 15 mins",
    is_active: true,
    sort_order: 10,
  },
  {
    platform: "phone",
    label: "PHONE",
    url: "+971 56 884 0900 | WhatsApp & Phone Support (24/7)",
    is_active: true,
    sort_order: 11,
  },
  {
    platform: "address",
    label: "OFFICE ADDRESS",
    url: "Dubai, UAE | Global Financial Intelligence Centre",
    is_active: true,
    sort_order: 12,
  },
];

/**
 * Fetch all social links for admin view using RPC or direct fallback.
 */
export async function getAllSocialLinksAdmin() {
  try {
    const { data, error } = await supabase.rpc("get_all_social_links_admin");
    if (!error && Array.isArray(data)) {
      return { data, error: null };
    }
    if (error) {
      console.warn("RPC get_all_social_links_admin returned error, falling back:", error);
    }
  } catch (rpcErr) {
    console.warn("RPC get_all_social_links_admin failed, falling back to table query:", rpcErr);
  }

  // Fallback to direct table query
  const { data, error } = await supabase
    .from("social_links")
    .select("*")
    .order("sort_order", { ascending: true });

  return { data, error };
}

/**
 * Upsert a social link (insert or update).
 * @param {Object} link
 * @param {string} link.platform - Unique platform slug (e.g. 'discord')
 * @param {string} link.label - Display label (e.g. 'Discord')
 * @param {string} link.url - Destination URL
 * @param {boolean} link.is_active - Active toggle
 * @param {number} link.sort_order - Ordering index
 */
export async function upsertSocialLink({ platform, label, url, is_active = true, sort_order = 0 }) {
  const cleanPlatform = String(platform || "").toLowerCase().trim();
  const cleanLabel = String(label || "").trim();
  const cleanUrl = String(url || "").trim();
  const numSortOrder = Number.isInteger(Number(sort_order)) ? Number(sort_order) : 0;
  const boolIsActive = Boolean(is_active);

  try {
    const { data, error } = await supabase.rpc("upsert_social_link", {
      p_platform: cleanPlatform,
      p_label: cleanLabel,
      p_url: cleanUrl,
      p_is_active: boolIsActive,
      p_sort_order: numSortOrder,
    });

    if (!error && data) {
      return { data, error: null };
    }
    if (error) {
      console.warn("RPC upsert_social_link error, falling back to direct query:", error);
    }
  } catch (rpcErr) {
    console.warn("RPC upsert_social_link exception, falling back:", rpcErr);
  }

  // Direct table fallback upsert
  const { data, error } = await supabase
    .from("social_links")
    .upsert(
      {
        platform: cleanPlatform,
        label: cleanLabel,
        url: cleanUrl,
        is_active: boolIsActive,
        sort_order: numSortOrder,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "platform" }
    )
    .select();

  return { data: Array.isArray(data) ? data[0] : data, error };
}

/**
 * Toggle social link active status.
 * @param {string} platform - Platform key
 * @param {boolean} isActive - New active status
 */
export async function toggleSocialLinkStatus(platform, isActive) {
  const cleanPlatform = String(platform || "").toLowerCase().trim();
  const boolIsActive = Boolean(isActive);

  try {
    const { data, error } = await supabase.rpc("toggle_social_link_status", {
      p_platform: cleanPlatform,
      p_is_active: boolIsActive,
    });

    if (!error && data) {
      return { data, error: null };
    }
    if (error) {
      console.warn("RPC toggle_social_link_status error, falling back:", error);
    }
  } catch (rpcErr) {
    console.warn("RPC toggle_social_link_status exception, falling back:", rpcErr);
  }

  // Fallback direct table update
  const { data, error } = await supabase
    .from("social_links")
    .update({
      is_active: boolIsActive,
      updated_at: new Date().toISOString(),
    })
    .eq("platform", cleanPlatform)
    .select();

  return { data: Array.isArray(data) ? data[0] : data, error };
}

/**
 * Delete a social platform row.
 * @param {string} platform - Platform key
 */
export async function deleteSocialLink(platform) {
  const cleanPlatform = String(platform || "").toLowerCase().trim();
  const { data, error } = await supabase
    .from("social_links")
    .delete()
    .eq("platform", cleanPlatform);

  return { data, error };
}

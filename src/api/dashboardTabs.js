import { supabase } from "@/lib/supabaseClient";

/**
 * Fetch all dashboard tabs for admin view using RPC or direct fallback.
 */
export async function getAllDashboardTabsAdmin() {
  try {
    // Attempt RPC first
    const { data, error } = await supabase.rpc("get_all_dashboard_tabs_admin");
    if (!error && data) {
      return { data, error: null };
    }
  } catch (rpcErr) {
    console.warn("RPC get_all_dashboard_tabs_admin failed, falling back to direct table query:", rpcErr);
  }

  // Fallback to direct table query
  const { data, error } = await supabase
    .from("dashboard_tabs")
    .select("*")
    .order("name", { ascending: true });

  return { data, error };
}

/**
 * Toggle dashboard tab visibility by ID.
 * @param {string} id - Tab UUID
 * @param {boolean} isVisible - New visibility state
 */
export async function toggleDashboardTabVisibility(id, isVisible) {
  try {
    // Attempt RPC first
    const { data, error } = await supabase.rpc("toggle_dashboard_tab_visibility", {
      p_id: id,
      p_is_visible: isVisible,
    });
    if (!error && data) {
      return { data, error: null };
    }
  } catch (rpcErr) {
    console.warn("RPC toggle_dashboard_tab_visibility failed, falling back to direct update:", rpcErr);
  }

  // Fallback to direct table update
  const { data, error } = await supabase
    .from("dashboard_tabs")
    .update({ is_visible: isVisible })
    .eq("id", id)
    .select();

  return { data: Array.isArray(data) ? data[0] : data, error };
}

/**
 * Add a new dashboard tab.
 * @param {string} name - Tab name
 * @param {boolean} isVisible - Initial visibility state (default: true)
 */
export async function addDashboardTab(name, isVisible = true) {
  try {
    // Attempt RPC first
    const { data, error } = await supabase.rpc("add_dashboard_tab", {
      p_name: name,
      p_is_visible: isVisible,
    });
    if (!error && data) {
      return { data, error: null };
    }
  } catch (rpcErr) {
    console.warn("RPC add_dashboard_tab failed, falling back to direct insert:", rpcErr);
  }

  // Fallback to direct table insert
  const { data, error } = await supabase
    .from("dashboard_tabs")
    .insert([{ name, is_visible: isVisible }])
    .select();

  return { data: Array.isArray(data) ? data[0] : data, error };
}

import { getAllDashboardTabsAdmin } from "@/api/dashboardTabs";

/**
 * Checks whether "Admin Panel Number Masking" is enabled.
 * If is_visible is false, number masking is disabled (returns false).
 * If is_visible is true or row not found, defaults to true.
 *
 * @returns {Promise<boolean>} Whether number masking should be active
 */
export async function getNumberMaskingSetting() {
  try {
    const { data, error } = await getAllDashboardTabsAdmin();
    if (error || !data) {
      return true; // default safe fallback
    }

    const maskingTab = data.find(
      (tab) =>
        tab.name?.toLowerCase().trim() === "admin panel number masking" ||
        tab.tab_key?.toLowerCase().trim() === "number_masking" ||
        tab.tab_name?.toLowerCase().trim() === "number masking"
    );

    if (maskingTab) {
      // If is_visible is false -> masking removed (false). If true -> masking active (true).
      return maskingTab.is_visible !== false;
    }

    return true;
  } catch (err) {
    console.warn("Failed to check number masking setting:", err);
    return true;
  }
}


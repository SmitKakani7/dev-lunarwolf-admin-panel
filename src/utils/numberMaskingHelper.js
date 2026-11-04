import { getAllDashboardTabsAdmin } from "@/api/dashboardTabs";

/**
 * Checks whether a user role is Admin or Super Admin
 * @param {string} [userRole]
 * @returns {boolean}
 */
export function isAdminOrSuperAdminRole(userRole) {
  const normalizedRole = (userRole || "").toLowerCase().trim();
  return (
    normalizedRole === "admin" ||
    normalizedRole === "super admin" ||
    normalizedRole === "super_admin" ||
    normalizedRole === "superadmin"
  );
}

/**
 * Checks whether "Admin Panel Number Masking" is enabled.
 * Admin and Super Admin users always see unmasked numbers (returns false).
 * For other roles: if is_visible is false, masking is disabled (returns false).
 * If is_visible is true or row not found, defaults to true.
 *
 * @param {string} [userRole] - The logged-in user's role name (e.g. "admin", "super admin")
 * @returns {Promise<boolean>} Whether number masking should be active
 */
export async function getNumberMaskingSetting(userRole) {
  // Admin and Super Admin never have masking — always see full numbers
  if (isAdminOrSuperAdminRole(userRole)) {
    return false;
  }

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


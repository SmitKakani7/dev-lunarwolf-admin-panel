/**
 * Centralized role utilities
 * Use these functions everywhere instead of manually checking role names
 * 
 * Role IDs and names are fetched during auth and stored in Redux as allRoles
 */

// Common role names (case-insensitive)
const ROLE_NAMES = {
    SALES: "Sales",
    ADMIN: "Admin",
    MANAGER: "Manager",
    EMPLOYEE: "Employee",
};

/**
 * Check if user is a salesman by role_id
 * @param {Object} user - User object from Redux auth state
 * @param {Object} authState - Auth state from Redux containing allRoles
 * @returns {boolean}
 */
export const isSalesmanRole = (user, authState) => {
    if (!user?.role_id || !authState?.allRoles) return false;
    const roleName = authState.allRoles[user.role_id];
    return roleName?.toLowerCase() === ROLE_NAMES.SALES.toLowerCase();
};

/**
 * Check if user is an admin by role_id
 * @param {Object} user - User object from Redux auth state
 * @param {Object} authState - Auth state from Redux containing allRoles
 * @returns {boolean}
 */
export const isAdminRole = (user, authState) => {
    if (!user?.role_id || !authState?.allRoles) return false;
    const roleName = authState.allRoles[user.role_id];
    return roleName?.toLowerCase() === ROLE_NAMES.ADMIN.toLowerCase();
};

/**
 * Get user's role name using role_id
 * @param {Object} user - User object from Redux auth state
 * @param {Object} authState - Auth state from Redux containing allRoles
 * @returns {string|null}
 */
export const getUserRoleName = (user, authState) => {
    if (!user?.role_id || !authState?.allRoles) return null;
    return authState.allRoles[user.role_id] || null;
};

/**
 * Get user's role ID
 * @param {Object} user - User object from Redux auth state
 * @returns {string|null}
 */
export const getUserRoleId = (user) => {
    if (!user) return null;
    return user?.role_id || null;
};

/**
 * Check if user has specific role by name using role_id
 * @param {Object} user - User object from Redux auth state
 * @param {string} roleName - Role name to check
 * @param {Object} authState - Auth state from Redux containing allRoles
 * @returns {boolean}
 */
export const hasRole = (user, roleName, authState) => {
    if (!user?.role_id || !roleName || !authState?.allRoles) return false;
    const userRole = authState.allRoles[user.role_id];
    return userRole?.toLowerCase() === roleName.toLowerCase();
};

/**
 * Check if user has any of the given roles
 * @param {Object} user - User object from Redux auth state
 * @param {string[]} roleNames - Array of role names to check
 * @param {Object} authState - Auth state from Redux containing allRoles
 * @returns {boolean}
 */
export const hasAnyRole = (user, roleNames = [], authState) => {
    if (!user?.role_id || !Array.isArray(roleNames) || roleNames.length === 0 || !authState?.allRoles) return false;
    return roleNames.some((roleName) => hasRole(user, roleName, authState));
};

/**
 * Check if user is approved
 * @param {Object} user - User object from Redux auth state
 * @returns {boolean}
 */
export const isUserApproved = (user) => {
    if (!user) return false;
    return user?.approval_status === "approved";
};

/**
 * Check if user is active
 * @param {Object} user - User object from Redux auth state
 * @returns {boolean}
 */
export const isUserActive = (user) => {
    if (!user) return false;
    return user?.is_active === true;
};

/**
 * Check if user is fully authorized (approved AND active)
 * @param {Object} user - User object from Redux auth state
 * @returns {boolean}
 */
export const isUserAuthorized = (user) => {
    return isUserApproved(user) && isUserActive(user);
};

/**
 * Get all available role names from Redux store
 * @param {Object} authState - Auth state from Redux
 * @returns {Object} - Object with role IDs as keys and role names as values
 */
export const getAllRoles = (authState) => {
    if (!authState?.allRoles) return {};
    return authState.allRoles;
};

/**
 * Get role name by role ID
 * @param {string} roleId - Role ID
 * @param {Object} authState - Auth state from Redux
 * @returns {string|null}
 */
export const getRoleNameById = (roleId, authState) => {
    if (!roleId || !authState?.allRoles) return null;
    return authState.allRoles[roleId] || null;
};

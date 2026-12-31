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

/**
 * Normalize role string for safe, tolerant comparisons
 */
export const normalizeRoleString = (str) =>
    String(str || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]/g, "");

/**
 * Detect if a role is a "Head Of..." role and return the normalized department key
 * @param {string} roleName
 * @returns {'sales'|'marketing'|'operations'|'customer_support'|null}
 */
export const getHeadDepartment = (roleName) => {
    if (!roleName) return null;
    const n = normalizeRoleString(roleName);
    if (!n) return null;

    if (
        n === "headofsales" ||
        n === "headofsale" ||
        n === "saleshead" ||
        n === "headsales"
    ) {
        return "sales";
    }
    if (
        n === "headofmarketing" ||
        n === "marketinghead" ||
        n === "headmarketing"
    ) {
        return "marketing";
    }
    if (
        n === "headofoperations" ||
        n === "headofoperation" ||
        n === "operationshead" ||
        n === "operationhead"
    ) {
        return "operations";
    }
    if (
        n === "headofcustomersupport" ||
        n === "customersupporthead" ||
        n === "headcustomersupport" ||
        (n === "customersupport" && roleName.toLowerCase().includes("head"))
    ) {
        return "customer_support";
    }

    if (n.startsWith("head") || n.endsWith("head") || n.includes("headof")) {
        if (n.includes("market")) return "marketing";
        if (n.includes("operat")) return "operations";
        if (n.includes("support") || n.includes("custom")) return "customer_support";
        if (n.includes("sale")) return "sales";
    }

    return null;
};

/**
 * Check whether a role name is any Head role
 * @param {string} roleName
 * @returns {boolean}
 */
export const isHeadRole = (roleName) => Boolean(getHeadDepartment(roleName));

/**
 * Check if a given role is the subordinate role for a head department
 * @param {'sales'|'marketing'|'operations'|'customer_support'} headDept
 * @param {string} roleName
 * @returns {boolean}
 */
export const isMatchingSubRole = (headDept, roleName) => {
    if (!headDept || !roleName) return false;
    const n = normalizeRoleString(roleName);
    if (!n) return false;
    if (n.includes("head")) return false;
    if (n === "user") return false;

    switch (headDept) {
        case "sales":
            return (
                n === "sales" ||
                n === "sale" ||
                n === "salesman" ||
                n === "salesagent" ||
                n === "agent" ||
                n === "salesrep" ||
                n === "salesrepresentative" ||
                n === "salesexecutive" ||
                n.includes("sale")
            );
        case "marketing":
            return n.includes("market");
        case "operations":
            return n.includes("operat");
        case "customer_support":
            return n.includes("support") || n.includes("custom");
        default:
            return false;
    }
};

/**
 * Filter a list of roles based on current user's role:
 * If user is a Head Of department, returns ONLY the matching subordinate role.
 * Otherwise, returns all non-"user" roles.
 * @param {string} currentUserRoleName
 * @param {Array} rolesList
 * @returns {Array}
 */
export const filterRolesForUser = (currentUserRoleName, rolesList = []) => {
    if (!Array.isArray(rolesList)) return [];
    const headDept = getHeadDepartment(currentUserRoleName);
    if (headDept) {
        return rolesList.filter((r) => isMatchingSubRole(headDept, r?.name || r?.label));
    }
    return rolesList.filter((r) => normalizeRoleString(r?.name || r?.label) !== "user");
};

/**
 * Find the matching subordinate role object from a list
 * @param {'sales'|'marketing'|'operations'|'customer_support'} headDept
 * @param {Array} rolesList
 * @returns {Object|null}
 */
export const findMatchingSubRole = (headDept, rolesList = []) => {
    if (!headDept || !Array.isArray(rolesList)) return null;
    return rolesList.find((r) => isMatchingSubRole(headDept, r?.name || r?.label)) || null;
};

/**
 * Returns true if the user's role is exempt from phone number masking
 * @param {Object|null} user
 * @param {Object} [allRoles={}]
 * @returns {boolean}
 */
export const canViewUnmaskedPhone = (user, allRoles = {}) => {
    if (!user) return false;
    const candidates = [
        user?.trader_master_role,
        user?.role,
        user?.roles?.name,
        allRoles?.[user?.role_id],
    ]
        .map((r) => String(r || "").toLowerCase().trim())
        .filter(Boolean);

    return candidates.some((r) => {
        const normalizedSpace = r.replace(/\s+/g, " ");
        return (
            r === "admin" ||
            r === "backend admin" ||
            r === "superadmin" ||
            r === "super admin" ||
            r === "super-admin" ||
            r.includes("superadmin") ||
            r.includes("super admin") ||
            r === "hr" ||
            r === "human resource" ||
            r === "human resources" ||
            /^head\s+of\b/.test(normalizedSpace)
        );
    });
};

import { useSelector } from "react-redux";

export function useHasPermission(permissionName) {
  const { permissions, user, allRoles } = useSelector((state) => state.auth);

  if (permissions === null) return false;

  // Grant full access only to users with the Admin role
  const userRole = (user?.roles?.name || allRoles?.[user?.role_id] || "").toLowerCase().trim();
  if (userRole === "admin") {
    return true;
  }

  return permissions.includes(permissionName.toLowerCase().trim());
}

"use client";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { loginUser, logoutUser, clearError, setPermissions } from "@/store/slices/authSlice";
import { fetchUserPermissions } from "@/api/supabaseRoles";
import { toast } from "sonner";

export function useAuth() {
  const dispatch = useDispatch();
  const router = useRouter();
  const { user, token, loading, error, permissions } = useSelector((state) => state.auth);

  const login = async (credentials, options = {}) => {
    const { rememberMe = false } = options;
    const result = await dispatch(loginUser(credentials));

    if (loginUser.fulfilled.match(result)) {
      if (rememberMe) {
        localStorage.setItem("rememberMe", "true");
        localStorage.setItem("savedEmail", credentials.email);
        localStorage.setItem("savedPassword", credentials.password);
      } else {
        localStorage.removeItem("rememberMe");
        localStorage.removeItem("savedEmail");
        localStorage.removeItem("savedPassword");
      }

      // Fetch and store permissions for this user
      const loggedInUser = result.payload.user;
      const allRoles = result.payload.allRoles || {};
      const userRole = (
        loggedInUser?.roles?.name ||
        allRoles[loggedInUser?.role_id] ||
        ""
      ).toLowerCase().trim();

      if (userRole !== "admin") {
        toast.error("Access Denied: Only administrators can log in here.");
        dispatch(logoutUser());
        return;
      }

      if (loggedInUser?.id || loggedInUser?.email) {
        const perms = await fetchUserPermissions(loggedInUser.id, loggedInUser.email);
        dispatch(setPermissions(perms));
      }

      toast.success("Login Successfully");
      router.push("/dashboard");
    } else {
      const apiMsg = result.payload || "";
      let errorMessage = apiMsg || "Invalid email or password";
      if (apiMsg.toLowerCase().includes("deactivate")) {
        errorMessage = "Your account is deactivated. Please contact the admin.";
      } else if (apiMsg.toLowerCase().includes("delete")) {
        errorMessage = "This account is deleted. Please contact the admin.";
      }
      toast.error(errorMessage);
    }
  };

  const logout = async () => {
    await dispatch(logoutUser());
    router.push("/");
  };

  return {
    user,
    token,
    loading,
    error,
    permissions,
    isAuthenticated: !!token,
    login,
    logout,
    clearError: () => dispatch(clearError()),
  };
}

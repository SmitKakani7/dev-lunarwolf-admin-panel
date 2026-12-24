/**
 * Drop-in replacement for fetch() that:
 * - Attaches the Bearer token automatically
 * - On 401: attempts to refresh the token and retry once before clearing auth
 */
import { refreshAccessToken } from "@/api/auth";

export async function fetchWithAuth(url, options = {}) {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";

    const headers = {
        accept: "application/json",
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "69420",
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
    };

    const res = await fetch(url, { ...options, headers });

    if (res.status === 401) {
        // Attempt to refresh token once before logging out
        try {
            const data = await refreshAccessToken();
            const newAccessToken = data.access_token;

            if (newAccessToken) {
                localStorage.setItem("token", newAccessToken);
                if (data.refresh_token) {
                    localStorage.setItem("refresh_token", data.refresh_token);
                }

                // Retry the original request with the new token
                const retryHeaders = {
                    ...headers,
                    Authorization: `Bearer ${newAccessToken}`,
                };
                const retryRes = await fetch(url, { ...options, headers: retryHeaders });

                if (retryRes.status === 401) {
                    // Still unauthorized after refresh — clear and redirect
                    clearAuthAndRedirect();
                    throw new Error("Unauthorized");
                }

                return retryRes;
            }
        } catch (refreshErr) {
            // Refresh failed — clear tokens and redirect to login
            clearAuthAndRedirect();
            throw new Error("Unauthorized");
        }
    }

    return res;
}

function clearAuthAndRedirect() {
    if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        localStorage.removeItem("refresh_token");
        localStorage.removeItem("user");
        localStorage.removeItem("permissions");
        window.location.href = "/";
    }
}

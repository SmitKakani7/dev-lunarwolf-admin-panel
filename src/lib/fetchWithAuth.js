/**
 * Drop-in replacement for fetch() that:
 * - Attaches the Bearer token automatically
 * - On 401: clears auth and redirects to login immediately
 */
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
        if (typeof window !== "undefined") {
            localStorage.removeItem("token");
            localStorage.removeItem("refresh_token");
            localStorage.removeItem("user");
            localStorage.removeItem("permissions");
            window.location.href = "/";
        }
        throw new Error("Unauthorized");
    }

    return res;
}

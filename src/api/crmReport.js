const BASE = `${process.env.NEXT_PUBLIC_BACKEND_URL}/crm`

function getToken() {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("token") || "";
}

export async function fetchProjectReport(project) {
    const q = project ? `?project=${encodeURIComponent(project)}` : "";
    const res = await fetch(`${BASE}/projects/report${q}`, {
        headers: {
            accept: "application/json",
            Authorization: `Bearer ${getToken()}`,
            "ngrok-skip-browser-warning": "69420",
        },
    });
    if (!res.ok) throw new Error(`Report fetch failed: ${res.status}`);
    return res.json();
}

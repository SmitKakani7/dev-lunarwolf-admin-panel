import { supabase } from "@/lib/supabaseClient";
import axiosInstance from "@/lib/axiosInstance";

const BASE = "/support";

const DEFAULT_STATUSES = [
  { id: 1, name: "OPEN", label: "Open" },
  { id: 2, name: "IN_PROGRESS", label: "In Progress" },
  { id: 3, name: "RESOLVED", label: "Resolved" },
  { id: 4, name: "CLOSED", label: "Closed" },
];

function unwrap(res) {
  const json = res?.data;
  if (json && typeof json === "object" && "data" in json) return json.data;
  return json;
}

function apiError(err) {
  const d = err?.response?.data;
  if (typeof d?.detail === "string") return d.detail;
  if (Array.isArray(d?.detail)) {
    return d.detail.map((x) => x?.msg || x?.message || String(x)).join(", ");
  }
  return d?.message || err?.message || "Request failed";
}

async function mutate(request) {
  try {
    const res = await request();
    return unwrap(res);
  } catch (err) {
    throw new Error(apiError(err));
  }
}

function appendIfPresent(form, key, value) {
  if (value === undefined || value === null || value === "") return;
  form.append(key, value);
}

export async function fetchTicketStatuses() {
  const { data, error } = await supabase
    .from("support_ticket_statuses")
    .select("id, name, label")
    .order("id", { ascending: true });

  if (error) {
    console.error("Failed to load support_ticket_statuses:", error);
    return DEFAULT_STATUSES;
  }
  return data?.length ? data : DEFAULT_STATUSES;
}

export async function fetchSupportTickets({
  page = 1,
  limit = 15,
  search = "",
  status = "",
  projectId = "",
  view = "open",
  userId = null,
  assignedTo = "",
} = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("support_tickets")
    .select("*, projects(id, value, label)", { count: "exact" })
    .order("created_at", { ascending: false });

  if (view === "open") {
    query = query.is("assigned_to", null).eq("status", "OPEN");
  } else if (view === "mine") {
    if (!userId) {
      return { data: [], total: 0, page, limit, total_pages: 0 };
    }
    query = query.eq("assigned_to", userId).neq("status", "CLOSED");
  } else if (assignedTo) {
    query = query.eq("assigned_to", assignedTo);
  }

  if (status) {
    query = query.eq("status", status);
  }

  if (projectId) {
    query = query.eq("project_id", projectId);
  }

  const term = search.trim();
  if (term) {
    query = query.or(
      [
        `ticket_id.ilike.%${term}%`,
        `name.ilike.%${term}%`,
        `email.ilike.%${term}%`,
        `contact_no.ilike.%${term}%`,
        `description.ilike.%${term}%`,
      ].join(",")
    );
  }

  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    data: data || [],
    total: count || 0,
    page,
    limit,
    total_pages: Math.ceil((count || 0) / limit),
  };
}

export async function fetchSupportTicketCounts(userId, projectId = "") {
  let openQuery = supabase
    .from("support_tickets")
    .select("id", { count: "exact", head: true })
    .is("assigned_to", null)
    .eq("status", "OPEN");

  let mineQuery = userId
    ? supabase
        .from("support_tickets")
        .select("id", { count: "exact", head: true })
        .eq("assigned_to", userId)
        .neq("status", "CLOSED")
    : null;

  let allQuery = supabase.from("support_tickets").select("id", { count: "exact", head: true });

  if (projectId) {
    openQuery = openQuery.eq("project_id", projectId);
    if (mineQuery) mineQuery = mineQuery.eq("project_id", projectId);
    allQuery = allQuery.eq("project_id", projectId);
  }

  const [openRes, mineRes, allRes] = await Promise.all([
    openQuery,
    mineQuery || Promise.resolve({ count: 0, error: null }),
    allQuery,
  ]);

  return {
    open: openRes.error ? 0 : openRes.count || 0,
    mine: mineRes.error ? 0 : mineRes.count || 0,
    all: allRes.error ? 0 : allRes.count || 0,
  };
}

export function subscribeSupportTickets(onChange) {
  const channel = supabase
    .channel("support_tickets_realtime")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "support_tickets" },
      () => onChange?.()
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function acceptTicket(ticketId, { employeeId, employeeName } = {}) {
  const form = new FormData();
  appendIfPresent(form, "employee_id", employeeId);
  appendIfPresent(form, "employee_name", employeeName);
  return mutate(() => axiosInstance.post(`${BASE}/tickets/${ticketId}/accept`, form));
}

export function releaseTicket(ticketId, { employeeId } = {}) {
  const form = new FormData();
  appendIfPresent(form, "employee_id", employeeId);
  return mutate(() => axiosInstance.post(`${BASE}/tickets/${ticketId}/release`, form));
}

export function assignTicket(ticketId, { employeeId, employeeName, adminNotes } = {}) {
  const form = new FormData();
  appendIfPresent(form, "employee_id", employeeId);
  appendIfPresent(form, "employee_name", employeeName);
  appendIfPresent(form, "admin_notes", adminNotes);
  return mutate(() => axiosInstance.post(`${BASE}/tickets/${ticketId}/assign`, form));
}

export function updateTicket(ticketId, payload = {}) {
  const form = new FormData();
  appendIfPresent(form, "status", payload.status);
  appendIfPresent(form, "admin_notes", payload.admin_notes);
  appendIfPresent(form, "name", payload.name);
  appendIfPresent(form, "email", payload.email);
  appendIfPresent(form, "contact_no", payload.contact_no);
  appendIfPresent(form, "description", payload.description);
  if (payload.image instanceof File) {
    form.append("image", payload.image);
  }
  return mutate(() => axiosInstance.patch(`${BASE}/tickets/${ticketId}`, form));
}

export function deleteTicket(ticketId) {
  return mutate(() => axiosInstance.delete(`${BASE}/tickets/${ticketId}`));
}

export function getEmployeeDisplayName(user) {
  if (!user) return "";
  const full = `${user.first_name || ""} ${user.last_name || ""}`.trim();
  return full || user.name || user.email || "Employee";
}

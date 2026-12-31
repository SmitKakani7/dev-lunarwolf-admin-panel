import { supabase } from "@/lib/supabaseClient";
import { SignUp } from "@/api/auth";
import { getDepartments } from "@/api/crm";
import { addUserCredits } from "@/api/users";

const isMissingLocationColumnError = (err) => {
  if (!err) return false;
  const msg = String(err.message || err.details || "").toLowerCase();
  return err.code === "42703" || msg.includes("hrms_office_location_id");
};

const getBaseSelect = (includeLocation = true) =>
  includeLocation
    ? `id, first_name, last_name, email, phone_number,
       is_active, is_email_verified, approval_status, role_id,
       hrms_office_location_id,
       created_at, updated_at, languages, departments,
       roles!users_role_id_fkey(name)`
    : `id, first_name, last_name, email, phone_number,
       is_active, is_email_verified, approval_status, role_id,
       created_at, updated_at, languages, departments,
       roles!users_role_id_fkey(name)`;

// ─── System Users / Employees ─────────────────────────────────────────────────

export async function fetchSystemUsersFromSupabase({
  page = 1,
  limit = 10,
  search = "",
  role_id = "",
  role_name = "",
  exclude_role_name = "user",
  department = "",
  hrms_office_location_id = "",
  office_location_id = "",
  location_id = "",
  location = "",
  includeLocation = true,
} = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("users")
    .select(getBaseSelect(includeLocation), { count: "exact" })
    .order("created_at", { ascending: false });

  if (search) {
    const trimmed = search.trim();
    const parts = trimmed.split(/\s+/);
    if (parts.length > 1) {
      const first = parts[0];
      const last = parts.slice(1).join(" ");
      query = query.or(
        `and(first_name.ilike.%${first}%,last_name.ilike.%${last}%),and(first_name.ilike.%${last}%,last_name.ilike.%${first}%),first_name.ilike.%${trimmed}%,last_name.ilike.%${trimmed}%,email.ilike.%${trimmed}%,phone_number.ilike.%${trimmed}%`
      );
    } else {
      query = query.or(
        `first_name.ilike.%${trimmed}%,last_name.ilike.%${trimmed}%,email.ilike.%${trimmed}%,phone_number.ilike.%${trimmed}%`
      );
    }
  }

  if (role_id) {
    query = query.eq("role_id", role_id);
  }

  if (department) {
    query = query.contains("departments", [department]);
  }

  const selectedLocId =
    hrms_office_location_id || office_location_id || location_id || location;
  if (selectedLocId && includeLocation) {
    query = query.eq("hrms_office_location_id", selectedLocId);
  }

  if (role_name) {
    const { data: roleData } = await supabase
      .from("roles")
      .select("id")
      .ilike("name", role_name)
      .maybeSingle();
    if (roleData) {
      query = query.eq("role_id", roleData.id);
    } else {
      return { data: [], total: 0, page, limit, total_pages: 0 };
    }
  }

  if (exclude_role_name) {
    const { data: roleData } = await supabase
      .from("roles")
      .select("id")
      .ilike("name", exclude_role_name)
      .maybeSingle();
    if (roleData) {
      query = query.neq("role_id", roleData.id);
    }
  }

  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) {
    if (includeLocation && isMissingLocationColumnError(error)) {
      return fetchSystemUsersFromSupabase({
        page,
        limit,
        search,
        role_id,
        role_name,
        exclude_role_name,
        department,
        includeLocation: false,
      });
    }
    throw error;
  }

  return {
    data: data || [],
    total: count || 0,
    page,
    limit,
    total_pages: Math.ceil((count || 0) / limit),
  };
}

export async function fetchSystemUserByIdFromSupabase(id, includeLocation = true) {
  const { data, error } = await supabase
    .from("users")
    .select(getBaseSelect(includeLocation))
    .eq("id", id)
    .single();

  if (error) {
    if (includeLocation && isMissingLocationColumnError(error)) {
      return fetchSystemUserByIdFromSupabase(id, false);
    }
    throw error;
  }
  return data;
}

export async function updateSystemUserApproval(id, approval_status) {
  const { data, error } = await supabase
    .from("users")
    .update({ approval_status })
    .eq("id", id)
    .select(`*, roles!users_role_id_fkey(name)`)
    .single();

  if (error) throw error;
  return data;
}

export async function updateSystemUserActive(id, is_active) {
  const { data, error } = await supabase
    .from("users")
    .update({ is_active })
    .eq("id", id)
    .select(`*, roles!users_role_id_fkey(name)`)
    .single();

  if (error) throw error;
  return data;
}

export async function assignRoleToSystemUser(userId, roleId) {
  const { data, error } = await supabase
    .from("users")
    .update({ role_id: roleId })
    .eq("id", userId)
    .select(`*, roles!users_role_id_fkey(name)`)
    .single();

  if (error) throw error;
  return data;
}

export async function createSystemUser({
  first_name,
  last_name,
  email,
  phone_number,
  password,
  role_id,
  languages,
  departments,
  department,
  hrms_office_location_id,
}) {
  const res = await SignUp({
    first_name: first_name.trim(),
    last_name: last_name.trim(),
    email: email.trim().toLowerCase(),
    phone_number: phone_number?.trim() || null,
    password,
    role_id: role_id || null,
    languages: languages || [],
    departments: departments || [],
    department: department || "",
    hrms_office_location_id: hrms_office_location_id || null,
  });

  const user = res.data?.data || res.data;
  if (!user) throw new Error("Signup failed: no user returned");

  if (user.id) {
    const updatePayload = {};
    if (role_id) updatePayload.role_id = role_id;
    if (languages) updatePayload.languages = languages;
    if (departments) updatePayload.departments = departments;
    if (hrms_office_location_id !== undefined) {
      updatePayload.hrms_office_location_id = hrms_office_location_id || null;
    }

    if (Object.keys(updatePayload).length > 0) {
      const { error: patchError } = await supabase
        .from("users")
        .update(updatePayload)
        .eq("id", user.id);

      if (patchError && isMissingLocationColumnError(patchError)) {
        delete updatePayload.hrms_office_location_id;
        if (Object.keys(updatePayload).length > 0) {
          await supabase.from("users").update(updatePayload).eq("id", user.id);
        }
      }
    }
  }

  return user;
}

export async function updateSystemUser(id, payload) {
  if (!id) throw new Error("User ID is required for update");

  // 1. If password is provided, call backend reset-password directly
  let backendPasswordReset = false;
  if (payload.password && process.env.NEXT_PUBLIC_BACKEND_URL) {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL.replace(/\/$/, "");
      const empToken =
        typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";

      const resetRes = await fetch(`${backendUrl}/auth/reset-password`, {
        method: "POST",
        headers: {
          accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          new_password: payload.password,
          user_id: id,
          emp_token: empToken,
        }),
      });
      if (resetRes.ok) {
        backendPasswordReset = true;
      }
    } catch (apiErr) {
      console.warn("Backend reset password warning:", apiErr.message);
    }
  }

  // 2. Try Supabase RPC `admin_update_user` if available
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc("admin_update_user", {
      p_user_id: id,
      p_first_name: payload.first_name !== undefined ? payload.first_name.trim() : null,
      p_last_name: payload.last_name !== undefined ? payload.last_name.trim() : null,
      p_email: payload.email !== undefined ? payload.email.trim().toLowerCase() : null,
      p_phone_number:
        payload.phone_number !== undefined
          ? payload.phone_number?.trim() || null
          : null,
      p_role_id: payload.role_id || null,
      p_languages: Array.isArray(payload.languages) ? payload.languages : [],
      p_departments: Array.isArray(payload.departments) ? payload.departments : [],
      p_password: backendPasswordReset ? null : payload.password || null,
    });

    if (!rpcError && rpcData) {
      if (payload.hrms_office_location_id !== undefined) {
        const { error: locErr } = await supabase
          .from("users")
          .update({ hrms_office_location_id: payload.hrms_office_location_id || null })
          .eq("id", id);
        if (locErr && !isMissingLocationColumnError(locErr)) {
          console.warn("Location update warning:", locErr.message);
        }
      }
      return rpcData;
    }
  } catch (rpcErr) {
    console.warn("admin_update_user RPC note:", rpcErr);
  }

  // 3. Direct Supabase table update fallback
  const updateFields = {};
  if (payload.first_name !== undefined) updateFields.first_name = payload.first_name.trim();
  if (payload.last_name !== undefined) updateFields.last_name = payload.last_name.trim();
  if (payload.email !== undefined) updateFields.email = payload.email.trim().toLowerCase();
  if (payload.phone_number !== undefined)
    updateFields.phone_number = payload.phone_number?.trim() || null;
  if (payload.role_id !== undefined) updateFields.role_id = payload.role_id || null;
  if (payload.languages !== undefined)
    updateFields.languages = Array.isArray(payload.languages) ? payload.languages : [];
  if (payload.departments !== undefined)
    updateFields.departments = Array.isArray(payload.departments) ? payload.departments : [];
  if (payload.hrms_office_location_id !== undefined)
    updateFields.hrms_office_location_id = payload.hrms_office_location_id || null;
  updateFields.updated_at = new Date().toISOString();

  let { data, error } = await supabase
    .from("users")
    .update(updateFields)
    .eq("id", id)
    .select(`*, roles!users_role_id_fkey(id, name)`)
    .maybeSingle();

  if (error && isMissingLocationColumnError(error)) {
    delete updateFields.hrms_office_location_id;
    const locRetry = await supabase
      .from("users")
      .update(updateFields)
      .eq("id", id)
      .select(`*, roles!users_role_id_fkey(id, name)`)
      .maybeSingle();
    data = locRetry.data;
    error = locRetry.error;
  }

  if (error) {
    const retry = await supabase
      .from("users")
      .update(updateFields)
      .eq("id", id)
      .select()
      .maybeSingle();
    if (!retry.error && retry.data) return retry.data;
    throw new Error(retry.error?.message || error.message || "Failed to update user.");
  }

  return data;
}

export async function deleteSystemUser(id) {
  if (!id) throw new Error("User ID is required for delete");

  // 1. Try Supabase RPC `admin_delete_user` first
  try {
    const { data, error } = await supabase.rpc("admin_delete_user", { p_user_id: id });
    if (!error && data?.success) {
      return data;
    }
  } catch (rpcErr) {
    console.warn("admin_delete_user RPC note:", rpcErr);
  }

  // 2. Fallback to existing server API route
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete user.");
  }
  return res.json().catch(() => ({ success: true }));
}

// ─── Credits ──────────────────────────────────────────────────────────────────

export async function fetchSystemUserCredits(userId) {
  const { data, error } = await supabase
    .from("user_credit_management")
    .select("id, user_id, available_credits, total_credits, created_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function addSystemUserCredits(userId, amount, description = null) {
  const res = await addUserCredits(userId, { amount, description });
  return res.data?.data || res.data;
}

// ─── Filter dropdown lookups ──────────────────────────────────────────────────

export async function fetchDepartmentsList() {
  try {
    const { data, error } = await supabase
      .from("departments")
      .select("id, value, label")
      .order("created_at", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map((d) => ({
        id: d.id,
        value: d.value || d.label || "",
        label: d.label || d.value || "",
      }));
    }
  } catch (err) {
    console.warn("Failed to load departments from Supabase:", err);
  }

  try {
    const res = await getDepartments();
    const list = res.data?.data || res.data || [];
    return list.map((d) => ({
      id: d.id || d.value || d.label,
      value: d.value || d.label || "",
      label: d.label || d.name || d.value || "",
    }));
  } catch {
    return [];
  }
}

export async function fetchOfficeLocationsList() {
  try {
    const { data, error } = await supabase
      .from("hrms_office_location")
      .select("*")
      .order("created_at", { ascending: true });

    if (!error && Array.isArray(data)) {
      return data;
    }
  } catch (err) {
    console.warn("Failed to load office locations from Supabase:", err);
  }
  return [];
}

import { supabase } from "@/lib/supabaseClient";
import { SignUp } from "@/api/auth";
import { getFlatSystemPermissions } from "@/config/permissions";

// ─── Permissions ──────────────────────────────────────────────────────────────

export async function fetchAllPermissions() {
  const { data, error } = await supabase
    .from("permissions")
    .select("id, name, description")
    .order("name", { ascending: true });
  if (error) throw error;

  const dbPerms = data || [];
  const dbNames = new Set(dbPerms.map((p) => p.name.toLowerCase().trim()));
  const codePerms = getFlatSystemPermissions();
  const missing = codePerms.filter((p) => !dbNames.has(p.name.toLowerCase().trim()));

  if (missing.length > 0) {
    try {
      const inserts = missing.map((p) => ({
        name: p.name.trim(),
        description: p.description?.trim() || null,
      }));
      const { data: insertedData, error: insertError } = await supabase
        .from("permissions")
        .upsert(inserts, { onConflict: "name" })
        .select("id, name, description");
      
      if (!insertError && insertedData) {
        // Create a map to deduplicate by name, preferring database records
        const combinedMap = {};
        dbPerms.forEach((p) => {
          combinedMap[p.name.toLowerCase().trim()] = p;
        });
        insertedData.forEach((p) => {
          combinedMap[p.name.toLowerCase().trim()] = p;
        });
        const combined = Object.values(combinedMap);
        combined.sort((a, b) => a.name.localeCompare(b.name));
        return combined;
      }
    } catch (e) {
      console.error("Auto-syncing permissions failed:", e);
    }
  }

  return dbPerms;
}

// ─── Roles ────────────────────────────────────────────────────────────────────

export async function fetchRolesFromSupabase({ page = 1, limit = 10, search = "" } = {}) {
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("roles")
    .select("id, name, description, permissions, created_at, updated_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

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

export async function fetchAllRoles() {
  const [rolesRes, permsRes] = await Promise.all([
    supabase
      .from("roles")
      .select("id, name, description, permissions")
      .order("name", { ascending: true }),
    supabase
      .from("permissions")
      .select("id, name, description"),
  ]);

  if (rolesRes.error) throw rolesRes.error;
  if (permsRes.error) throw permsRes.error;

  const permsMap = Object.fromEntries(
    (permsRes.data || []).map((p) => [p.id, p])
  );

  return (rolesRes.data || []).map((role) => ({
    ...role,
    permissions: (role.permissions || []).map((entry) => {
      const id = typeof entry === "string" ? entry : entry?.id;
      const fromDb = id ? permsMap[id] : null;
      return fromDb
        ? { id: fromDb.id, name: fromDb.name, description: fromDb.description }
        : { id, name: entry?.name || id || "", description: entry?.description || null };
    }),
  }));
}

export async function createRole({ name, description, permissions }) {
  const res = await fetch(`/api/admin/roles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name, description, permissions }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to create role.");
  }
  return res.json();
}

export async function updateRole(id, { name, description, permissions }) {
  const payload = {
    name: name.trim(),
    description: description?.trim() || null,
  };
  // only update permissions if explicitly provided (not undefined)
  if (permissions !== undefined) {
    payload.permissions = permissions;
  }
  const res = await fetch(`/api/admin/roles/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to update role.");
  }
  return res.json();
}

export async function deleteRoleFromSupabase(id) {
  const res = await fetch(`/api/admin/roles/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete role.");
  }
}

// ─── Users with roles ─────────────────────────────────────────────────────────

export async function fetchUsersWithRoles({ page = 1, limit = 10, search = "", role_id = "", role_name = "", permission_name = "" } = {}) {
  let targetRoleIds = null;
  if (permission_name) {
    try {
      const roles = await fetchAllRoles();
      const normPerm = permission_name.toLowerCase().trim();
      targetRoleIds = roles
        .filter((r) => (r.permissions || []).some((p) => p.name?.toLowerCase().trim() === normPerm))
        .map((r) => r.id);
    } catch (e) {
      console.error("Error fetching roles for permission filtering:", e);
      targetRoleIds = [];
    }
  }

  if (targetRoleIds && targetRoleIds.length === 0) {
    return {
      data: [],
      total: 0,
      page,
      limit,
      total_pages: 0,
    };
  }

  // When filtering by role_name we need to fetch all matching rows first
  const useRange = !role_name;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = supabase
    .from("users")
    .select(
      `id, first_name, last_name, email, phone_number,
       is_active, approval_status, role_id,
       roles!users_role_id_fkey(id, name),
       referral_code,
       referred_by:referred_by_id(email),
       created_at, languages, departments`,
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (targetRoleIds) {
    query = query.in("role_id", targetRoleIds);
  }

  if (useRange) {
    query = query.range(from, to);
  }

  if (search) {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`
    );
  }

  if (role_id) {
    query = query.eq("role_id", role_id);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  // filter by role name client-side
  const filtered = role_name
    ? (data || []).filter((u) => u.roles?.name?.toLowerCase() === role_name.toLowerCase())
    : (data || []);

  return {
    data: filtered,
    total: role_name ? filtered.length : (count || 0),
    page,
    limit,
    total_pages: Math.ceil((role_name ? filtered.length : (count || 0)) / limit),
  };
}

export async function createUserWithRole({
  first_name, last_name, email, phone_number, password, role_id, languages, departments, department,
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
  });
  // backend returns the created user — normalise to a consistent shape
  const user = res.data?.data || res.data;
  if (!user) throw new Error("Signup failed: no user returned");

  // If the backend doesn't persist role_id, languages, departments, patch it in Supabase directly
  if (user.id) {
    const updatePayload = {};
    if (role_id) updatePayload.role_id = role_id;
    if (languages) updatePayload.languages = languages;
    if (departments) updatePayload.departments = departments;
    
    if (Object.keys(updatePayload).length > 0) {
      await supabase.from("users").update(updatePayload).eq("id", user.id);
    }
  }

  return user;
}

export async function updateUserRole(userId, roleId) {
  const { data, error } = await supabase
    .from("users")
    .update({ role_id: roleId })
    .eq("id", userId)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateUserWithRole(id, { first_name, last_name, email, phone_number, role_id, languages, departments }) {
  if (!id) throw new Error("User ID is required for update");
  const { data, error } = await supabase
    .from("users")
    .update({
      first_name,
      last_name,
      email,
      phone_number,
      role_id: role_id || null,
      languages: languages || [],
      departments: departments || [],
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteUserFromRoleManagement(id) {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to delete user.");
  }
}

// ─── Fetch permissions for a logged-in user ───────────────────────────────────

export async function fetchUserPermissions(userId, userEmail) {
  if (!userId && !userEmail) return [];

  // Try by id first, fallback to email
  let userData = null;

  if (userId) {
    const { data } = await supabase
      .from("users")
      .select("role_id")
      .eq("id", userId)
      .maybeSingle();
    userData = data;
  }

  if (!userData?.role_id && userEmail) {
    const { data } = await supabase
      .from("users")
      .select("role_id")
      .eq("email", userEmail.toLowerCase().trim())
      .maybeSingle();
    userData = data;
  }

  if (!userData?.role_id) return [];

  // Get the role's permissions array
  const { data: roleData, error: roleError } = await supabase
    .from("roles")
    .select("permissions")
    .eq("id", userData.role_id)
    .maybeSingle();

  if (roleError || !roleData?.permissions?.length) return [];

  // Resolve permission ids to names
  const permIds = roleData.permissions.map((p) =>
    typeof p === "string" ? p : p?.id
  ).filter(Boolean);

  const { data: perms, error: permsError } = await supabase
    .from("permissions")
    .select("id, name")
    .in("id", permIds);

  if (permsError) return [];
  return (perms || []).map((p) => p.name.toLowerCase().trim());
}

// ─── Direct Supabase — Permissions CRUD ──────────────────────────────────────────

export async function fetchPermissionsApi() {
  return fetchAllPermissions();
}

export async function createPermissionApi({ name, description }) {
  const { data, error } = await supabase
    .from("permissions")
    .insert([{ 
      name: name.trim(), 
      description: description?.trim() || null
    }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updatePermissionApi(id, { name, description }) {
  const { data, error } = await supabase
    .from("permissions")
    .update({ 
      name: name.trim(), 
      description: description?.trim() || null
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deletePermissionApi(id) {
  const { error } = await supabase
    .from("permissions")
    .delete()
    .eq("id", id);
  if (error) throw error;
}

// ─── Assign permissions to a role (updates the role's permissions array) ──────
export async function assignPermissionsToRole(roleId, permissionIds) {
  const res = await fetch(`/api/admin/roles/${roleId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ permissions: permissionIds }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to assign permissions.");
  }
  return res.json();
}

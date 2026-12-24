import { supabase } from "@/lib/supabaseClient";
import axiosInstance from "@/lib/axiosInstance";

export const EMAIL_TEMPLATES_TABLE = "email_templates";
export const EMAIL_CREDENTIALS_TABLE = "email_credentials";
export const EMAIL_SEND_LOGS_TABLE = "email_send_logs";

/**
 * Fetch all email templates from Supabase
 */
export async function fetchEmailTemplates({ search = "", category = "all", page = 1, limit = 50 } = {}) {
  try {
    let query = supabase
      .from(EMAIL_TEMPLATES_TABLE)
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (search && search.trim()) {
      query = query.or(`name.ilike.%${search.trim()}%,subject.ilike.%${search.trim()}%,category.ilike.%${search.trim()}%`);
    }

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    if (limit) {
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Supabase fetchEmailTemplates error:", error.message);
      return {
        data: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
        error: error.message
      };
    }

    return {
      data: data || [],
      total: count ?? (data ? data.length : 0),
      page,
      limit,
      totalPages: Math.ceil((count ?? (data ? data.length : 0)) / limit)
    };
  } catch (err) {
    console.error("fetchEmailTemplates catch error:", err);
    return {
      data: [],
      total: 0,
      page,
      limit,
      totalPages: 0,
      error: err.message
    };
  }
}

/**
 * Fetch a single template by ID
 */
export async function fetchEmailTemplateById(id) {
  const { data, error } = await supabase
    .from(EMAIL_TEMPLATES_TABLE)
    .select("*")
    .eq("id", id)
    .single();

  if (error) throw error;
  return data;
}

/**
 * Create a new email template in Supabase
 */
export async function createEmailTemplate(templateData) {
  const {
    name,
    subject,
    description = "",
    category = "General",
    html_content,
    plain_text = "",
    preview_image_url = null,
    is_active = true
  } = templateData;

  if (!name?.trim()) throw new Error("Template name is required.");
  if (!subject?.trim()) throw new Error("Template subject is required.");
  if (!html_content?.trim()) throw new Error("HTML content is required.");

  const payload = {
    name: name.trim(),
    subject: subject.trim(),
    description: description?.trim() || "",
    category: category?.trim() || "General",
    html_content: html_content.trim(),
    plain_text: plain_text?.trim() || "",
    preview_image_url: preview_image_url || null,
    is_active: is_active ?? true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from(EMAIL_TEMPLATES_TABLE)
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Error creating email template in Supabase:", error);
    throw error;
  }

  return data;
}

/**
 * Update an existing email template in Supabase
 */
export async function updateEmailTemplate(id, templateData) {
  if (!id) throw new Error("Template ID is required for update.");

  const payload = {
    ...templateData,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from(EMAIL_TEMPLATES_TABLE)
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating email template in Supabase:", error);
    throw error;
  }

  return data;
}

/**
 * Delete an email template from Supabase
 */
export async function deleteEmailTemplate(id) {
  if (!id) throw new Error("Template ID is required for deletion.");

  const { error } = await supabase
    .from(EMAIL_TEMPLATES_TABLE)
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting email template in Supabase:", error);
    throw error;
  }

  return true;
}

/**
 * Send email via backend endpoint POST /api/v1/users/send-email (multipart/form-data)
 */
export async function sendEmailMessage(payload) {
  const {
    filter,
    emails = "",
    subject,
    body,
    htmlContent,
    template_id,
    templateId,
    attachment,
    attachments,
    provider,
    body_type,
    bodyType
  } = payload;

  const formData = new FormData();

  // 1. Provider (from curl: -F 'provider=microsoft')
  const resolvedProvider = provider || payload.credential_provider;
  if (resolvedProvider && resolvedProvider !== "none" && resolvedProvider !== "auto") {
    formData.append("provider", String(resolvedProvider).toLowerCase().trim());
  }

  // 2. Emails (from curl: -F 'emails=recipient@example.com')
  const emailsValue = emails
    ? Array.isArray(emails)
      ? emails.map((e) => (typeof e === "object" ? e.email || e.value : e)).filter(Boolean).join(",")
      : String(emails).trim()
    : "";
  formData.append("emails", emailsValue);

  // 3. Audience Filter (if emails is provided, filter must be blank "")
  let filterVal = "";
  if (!emailsValue) {
    const rawFilter = filter?.query || filter?.type || filter;
    if (rawFilter && rawFilter !== "none") {
      filterVal = String(rawFilter).trim();
    } else {
      filterVal = "active";
    }
  }
  formData.append("filter", filterVal);

  // 4. Template ID if selected
  const activeTemplateId = template_id || templateId;
  if (activeTemplateId && activeTemplateId !== "none") {
    formData.append("template_id", String(activeTemplateId));
  } else {
    formData.append("template_id", "");
  }

  // 5. Subject
  if (subject && String(subject).trim()) {
    formData.append("subject", String(subject).trim());
  } else {
    formData.append("subject", "");
  }

  // 6. Body Content (HTML or Plain text)
  const messageBody = body || htmlContent || payload.content || "";
  if (messageBody && String(messageBody).trim()) {
    formData.append("body", String(messageBody).trim());
  } else {
    formData.append("body", "");
  }

  // 7. Body Type (from curl: -F 'body_type=html')
  const activeBodyType =
    body_type ||
    bodyType ||
    (messageBody && /<[a-z][\s\S]*>/i.test(messageBody) ? "html" : "html");
  formData.append("body_type", String(activeBodyType).toLowerCase().trim());

  // 8. File Attachment (PDF, Statement, Document - Microsoft Graph file attachment engine)
  const attachedFile =
    attachment ||
    (Array.isArray(attachments) && attachments[0]?.rawFile
      ? attachments[0].rawFile
      : Array.isArray(attachments) && attachments[0] instanceof File
        ? attachments[0]
        : Array.isArray(attachments) && attachments.length > 0
          ? attachments[0]
          : null);
  if (attachedFile instanceof File || attachedFile instanceof Blob) {
    formData.append("attachment", attachedFile, attachedFile.name || "statement.pdf");
  }

  // 9. Sender Credential ID (optional)
  const activeCredentialId = payload.credential_id || payload.credentialId;
  if (activeCredentialId && activeCredentialId !== "none" && activeCredentialId !== "microsoft_default") {
    formData.append("credential_id", String(activeCredentialId));
  }

  // 10. Dynamic Variables map (optional)
  if (payload.variables && typeof payload.variables === "object") {
    formData.append("variables", JSON.stringify(payload.variables));
  }

  // 11. Dry-Run Simulation (from curl: -F 'dry_run=true')
  if (payload.dry_run || payload.dryRun) {
    formData.append("dry_run", "true");
  }

  // Determine endpoint depending on BASE_URL
  const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const endpoint = baseURL.endsWith("/api/v1") ? "/users/send-email" : "/api/v1/users/send-email";

  try {
    const response = await axiosInstance.post(endpoint, formData);
    return {
      success: true,
      data: response.data?.data || response.data,
      message:
        response.data?.message ||
        (payload.dry_run || payload.dryRun
          ? "Dry-run simulation completed successfully"
          : "Email dispatched successfully"),
      is_dry_run: Boolean(payload.dry_run || payload.dryRun)
    };
  } catch (error) {
    console.error("sendEmailMessage error:", error);
    const errorMsg =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      "Failed to dispatch email.";
    throw new Error(errorMsg);
  }
}

/* ==========================================================================
   2. EMAIL CREDENTIALS (Microsoft 365 & SMTP Management)
   ========================================================================== */

const EMAIL_CREDENTIALS_API_URL = "/admin/email-credentials";

/**
 * Helper to extract clean error message from backend API response
 */
function parseBackendError(err, defaultMsg = "Operation failed") {
  if (err?.response?.data) {
    const data = err.response.data;
    const detail = data.detail || data.message || data.error;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail.map((d) => d.msg || d.message || JSON.stringify(d)).join(", ");
    }
    if (typeof detail === "object" && detail !== null) {
      return Object.values(detail).join(", ");
    }
  }
  return err?.message || defaultMsg;
}

/**
 * Fetch all email credentials from Backend API (with Supabase fallback)
 */
export async function fetchEmailCredentials({ search = "" } = {}) {
  // 1. Try Backend REST API first
  try {
    const res = await axiosInstance.get(EMAIL_CREDENTIALS_API_URL, {
      params: search && search.trim() ? { search: search.trim() } : {}
    });

    const list = res.data?.data || res.data?.items || (Array.isArray(res.data) ? res.data : null);
    if (Array.isArray(list)) {
      return list;
    }
  } catch (backendErr) {
    console.warn("Backend GET /admin/email-credentials unavailable, falling back to Supabase:", backendErr.message);
  }

  // 2. Supabase Fallback
  try {
    let query = supabase
      .from(EMAIL_CREDENTIALS_TABLE)
      .select("*")
      .order("created_at", { ascending: false });

    if (search && search.trim()) {
      query = query.or(`name.ilike.%${search.trim()}%,from_email.ilike.%${search.trim()}%,smtp_host.ilike.%${search.trim()}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Supabase fetchEmailCredentials error:", error.message);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error("fetchEmailCredentials catch error:", err);
    return [];
  }
}

/**
 * Create a new Email credential (Microsoft 365 or SMTP) via Backend API
 */
export async function createEmailCredential(credentialData) {
  const {
    name,
    provider = "smtp",
    from_name = "",
    // Microsoft 365 specific
    ms_tenant_id,
    ms_client_id,
    ms_client_secret,
    ms_sender_email,
    // SMTP specific
    smtp_host,
    smtp_port = 587,
    smtp_user,
    smtp_password = "",
    from_email,
    // Common
    is_default = false,
    is_active = true
  } = credentialData;

  if (!name?.trim()) throw new Error("Credential name is required.");

  let payload = {};

  if (provider === "microsoft") {
    if (!ms_tenant_id?.trim()) throw new Error("Azure Tenant ID is required for Microsoft 365.");
    if (!ms_client_id?.trim()) throw new Error("Azure Client ID is required for Microsoft 365.");
    if (!ms_client_secret?.trim()) throw new Error("Azure Client Secret is required for Microsoft 365.");
    if (!ms_sender_email?.trim()) throw new Error("Sender Email is required for Microsoft 365.");

    payload = {
      name: name.trim(),
      provider: "microsoft",
      from_name: from_name?.trim() || "",
      ms_tenant_id: ms_tenant_id.trim(),
      ms_client_id: ms_client_id.trim(),
      ms_client_secret: ms_client_secret,
      ms_sender_email: ms_sender_email.trim(),
      is_default: Boolean(is_default),
      is_active: is_active ?? true
    };
  } else {
    // Custom SMTP
    if (!smtp_host?.trim()) throw new Error("SMTP host is required.");
    if (!from_email?.trim()) throw new Error("From Email is required.");

    payload = {
      name: name.trim(),
      provider: "smtp",
      from_name: from_name?.trim() || "",
      smtp_host: smtp_host.trim(),
      smtp_port: Number(smtp_port) || 587,
      smtp_user: smtp_user?.trim() || "",
      smtp_password: smtp_password || "",
      from_email: from_email.trim(),
      is_default: Boolean(is_default),
      is_active: is_active ?? true
    };
  }

  // 1. Send to Backend REST API (POST /api/v1/admin/email-credentials)
  try {
    const response = await axiosInstance.post(EMAIL_CREDENTIALS_API_URL, payload);
    return response.data?.data || response.data;
  } catch (backendError) {
    console.warn("Backend POST /admin/email-credentials error:", backendError.response?.data || backendError.message);

    // If backend returned explicit HTTP validation or business logic error, throw it directly
    if (backendError.response?.status >= 400 && backendError.response?.status < 500) {
      throw new Error(parseBackendError(backendError, "Failed to create email credential."));
    }

    // 2. Supabase Fallback if backend server is unreachable (status 502/503/network error)
    try {
      const supabasePayload = {
        name: payload.name,
        from_email: payload.ms_sender_email || payload.from_email || "",
        from_name: payload.from_name || "",
        smtp_host: payload.smtp_host || (payload.provider === "microsoft" ? "smtp.office365.com" : ""),
        smtp_port: payload.smtp_port || 587,
        smtp_user: payload.smtp_user || payload.ms_sender_email || "",
        smtp_password: payload.smtp_password || payload.ms_client_secret || "",
        is_active: payload.is_active ?? true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from(EMAIL_CREDENTIALS_TABLE)
        .insert([supabasePayload])
        .select()
        .single();

      if (error) {
        console.error("Supabase fallback insert error:", error);
        throw new Error(parseBackendError(backendError, error.message));
      }

      return {
        ...data,
        ...payload
      };
    } catch (sbErr) {
      throw new Error(parseBackendError(backendError, sbErr.message));
    }
  }
}

/**
 * Update an existing Email credential
 * PUT /api/v1/admin/email-credentials/:id
 */
export async function updateEmailCredential(id, credentialData) {
  if (!id) throw new Error("Credential ID is required for update.");

  // Clean payload: omit empty secret/password if not rotated
  const cleanPayload = {};
  Object.keys(credentialData).forEach((key) => {
    const val = credentialData[key];
    if ((key === "ms_client_secret" || key === "smtp_password") && (!val || val === "")) {
      return;
    }
    if (val !== undefined) {
      cleanPayload[key] = val;
    }
  });

  // 1. Try Backend REST API (PUT /api/v1/admin/email-credentials/:id)
  try {
    const res = await axiosInstance.put(
      `${EMAIL_CREDENTIALS_API_URL}/${id}`,
      cleanPayload,
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        }
      }
    );
    return res.data?.data || res.data;
  } catch (backendErr) {
    console.warn("Backend PUT /admin/email-credentials failed, trying Supabase:", backendErr.message);
    if (backendErr.response?.status >= 400 && backendErr.response?.status < 500) {
      throw new Error(parseBackendError(backendErr, "Failed to update email credential."));
    }
  }

  // 2. Supabase Fallback
  const payload = {
    ...cleanPayload,
    ...(cleanPayload.smtp_port ? { smtp_port: Number(cleanPayload.smtp_port) } : {}),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from(EMAIL_CREDENTIALS_TABLE)
    .update(payload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error updating email credential in Supabase:", error);
    throw error;
  }

  return data;
}

/**
 * Delete an Email credential
 */
export async function deleteEmailCredential(id) {
  if (!id) throw new Error("Credential ID is required for deletion.");

  // 1. Try Backend REST API (DELETE /api/v1/admin/email-credentials/:id)
  try {
    await axiosInstance.delete(`${EMAIL_CREDENTIALS_API_URL}/${id}`);
    return true;
  } catch (backendErr) {
    console.warn("Backend DELETE /admin/email-credentials failed, trying Supabase:", backendErr.message);
    if (backendErr.response?.status >= 400 && backendErr.response?.status < 500) {
      throw new Error(parseBackendError(backendErr, "Failed to delete email credential."));
    }
  }

  // 2. Supabase Fallback
  const { error } = await supabase
    .from(EMAIL_CREDENTIALS_TABLE)
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting email credential in Supabase:", error);
    throw error;
  }

  return true;
}

/**
 * Test an Email credential by sending a test message to recipient_email
 * Supports:
 * - With credential_id: { recipient_email, credential_id }
 * - On-the-fly Microsoft: { recipient_email, provider: "microsoft", ms_tenant_id, ms_client_id, ms_client_secret, ms_sender_email }
 * - On-the-fly SMTP: { recipient_email, provider: "smtp", smtp_host, smtp_port, smtp_user, smtp_password, from_email }
 */
export async function testEmailCredential(payload) {
  if (!payload?.recipient_email?.trim()) {
    throw new Error("Recipient email address is required.");
  }

  try {
    const res = await axiosInstance.post(`${EMAIL_CREDENTIALS_API_URL}/test`, payload);
    return {
      success: true,
      data: res.data?.data || res.data,
      message: res.data?.message || res.data?.detail || "Test email delivered successfully!"
    };
  } catch (error) {
    console.error("testEmailCredential error:", error);
    const msg = parseBackendError(error, "Failed to deliver test email.");
    throw new Error(msg);
  }
}

/**
 * Set an Email credential profile as System Default
 * POST /api/v1/admin/email-credentials/:id/set-default
 */
export async function setDefaultEmailCredential(id) {
  if (!id) throw new Error("Credential ID is required.");

  // 1. Try Backend REST API
  try {
    const res = await axiosInstance.post(
      `${EMAIL_CREDENTIALS_API_URL}/${id}/set-default`,
      {},
      {
        headers: {
          Accept: "application/json"
        }
      }
    );
    return {
      success: true,
      data: res.data?.data || res.data,
      message: res.data?.message || "Email profile set as system default successfully!"
    };
  } catch (backendErr) {
    console.warn(`Backend POST /admin/email-credentials/${id}/set-default failed, trying Supabase:`, backendErr.message);

    if (backendErr.response?.status >= 400 && backendErr.response?.status < 500) {
      throw new Error(parseBackendError(backendErr, "Failed to set default email profile."));
    }

    // 2. Supabase Fallback: unset default on all other credentials, set default on this ID
    try {
      await supabase
        .from(EMAIL_CREDENTIALS_TABLE)
        .update({ is_default: false })
        .neq("id", id);

      const { data, error } = await supabase
        .from(EMAIL_CREDENTIALS_TABLE)
        .update({ is_default: true, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) {
        console.error("Supabase fallback setDefault error:", error);
        throw error;
      }

      return {
        success: true,
        data,
        message: "Email profile set as system default successfully!"
      };
    } catch (sbErr) {
      throw new Error(parseBackendError(backendErr, sbErr.message));
    }
  }
}

/* ==========================================================================
   3. EMAIL SEND LOGS (Supabase Direct)
   ========================================================================== */

/**
 * Fetch email send logs from Supabase
 */
export async function fetchEmailSendLogs({ search = "", status = "all", date = "", page = 1, limit = 50 } = {}) {
  try {
    let query = supabase
      .from(EMAIL_SEND_LOGS_TABLE)
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (search && search.trim()) {
      query = query.or(`subject.ilike.%${search.trim()}%,filter_used.ilike.%${search.trim()}%,template_name.ilike.%${search.trim()}%,credential_name.ilike.%${search.trim()}%`);
    }

    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    if (date && date.trim()) {
      const startDate = `${date.trim()}T00:00:00.000Z`;
      const endDate = `${date.trim()}T23:59:59.999Z`;
      query = query.gte("created_at", startDate).lte("created_at", endDate);
    }

    if (limit) {
      const from = (page - 1) * limit;
      const to = from + limit - 1;
      query = query.range(from, to);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error("Supabase fetchEmailSendLogs error:", error.message);
      return {
        data: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
        error: error.message
      };
    }

    return {
      data: data || [],
      total: count ?? (data ? data.length : 0),
      page,
      limit,
      totalPages: Math.ceil((count ?? (data ? data.length : 0)) / limit)
    };
  } catch (err) {
    console.error("fetchEmailSendLogs catch error:", err);
    return {
      data: [],
      total: 0,
      page,
      limit,
      totalPages: 0,
      error: err.message
    };
  }
}

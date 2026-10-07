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
    attachments
  } = payload;

  const formData = new FormData();

  // 1. Emails (from curl: -F 'emails=')
  const emailsValue = emails
    ? Array.isArray(emails)
      ? emails.map((e) => (typeof e === "object" ? e.email || e.value : e)).filter(Boolean).join(",")
      : String(emails).trim()
    : "";
  formData.append("emails", emailsValue);

  // 2. Audience Filter (if emails is provided, filter must be blank "")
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

  // 3. Template ID if selected
  const activeTemplateId = template_id || templateId;
  if (activeTemplateId && activeTemplateId !== "none") {
    formData.append("template_id", String(activeTemplateId));
  } else {
    formData.append("template_id", "");
  }

  // 4. Subject (optional with template or custom)
  if (subject && String(subject).trim()) {
    formData.append("subject", String(subject).trim());
  } else {
    formData.append("subject", "");
  }

  // 5. Body Content (HTML or Plain text)
  const messageBody = body || htmlContent || payload.content || "";
  if (messageBody && String(messageBody).trim()) {
    formData.append("body", String(messageBody).trim());
  } else {
    formData.append("body", "");
  }

  // 6. File Attachment
  const attachedFile =
    attachment ||
    (Array.isArray(attachments) && attachments[0]?.rawFile
      ? attachments[0].rawFile
      : Array.isArray(attachments) && attachments[0] instanceof File
        ? attachments[0]
        : null);
  if (attachedFile instanceof File || attachedFile instanceof Blob) {
    formData.append("attachment", attachedFile, attachedFile.name || "attachment.pdf");
  }


  // 7. Sender SMTP Credential ID (optional)
  const activeCredentialId = payload.credential_id || payload.credentialId;
  if (activeCredentialId && activeCredentialId !== "none") {
    formData.append("credential_id", String(activeCredentialId));
  }

  // Determine endpoint depending on BASE_URL
  const baseURL = process.env.NEXT_PUBLIC_BACKEND_URL || "";
  const endpoint = baseURL.endsWith("/api/v1") ? "/users/send-email" : "/api/v1/users/send-email";

  try {
    const response = await axiosInstance.post(endpoint, formData);
    return {
      success: true,
      data: response.data,
      message: response.data?.message || "Email dispatched successfully"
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
   2. EMAIL CREDENTIALS (SMTP Management)
   ========================================================================== */

/**
 * Fetch all SMTP credentials from Supabase
 */
export async function fetchEmailCredentials({ search = "" } = {}) {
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
 * Create a new SMTP credential in Supabase
 */
export async function createEmailCredential(credentialData) {
  const {
    name,
    smtp_host,
    smtp_port = 587,
    smtp_user,
    smtp_password = "",
    from_email,
    from_name = "",
    is_active = true
  } = credentialData;

  if (!name?.trim()) throw new Error("Credential name is required.");
  if (!smtp_host?.trim()) throw new Error("SMTP host is required.");
  if (!from_email?.trim()) throw new Error("From Email is required.");

  const payload = {
    name: name.trim(),
    smtp_host: smtp_host.trim(),
    smtp_port: Number(smtp_port) || 587,
    smtp_user: smtp_user?.trim() || "",
    smtp_password: smtp_password || "",
    from_email: from_email.trim(),
    from_name: from_name?.trim() || "",
    is_active: is_active ?? true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from(EMAIL_CREDENTIALS_TABLE)
    .insert([payload])
    .select()
    .single();

  if (error) {
    console.error("Error creating email credential in Supabase:", error);
    throw error;
  }

  return data;
}

/**
 * Update an existing SMTP credential in Supabase
 */
export async function updateEmailCredential(id, credentialData) {
  if (!id) throw new Error("Credential ID is required for update.");

  const payload = {
    ...credentialData,
    ...(credentialData.smtp_port ? { smtp_port: Number(credentialData.smtp_port) } : {}),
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
 * Delete an SMTP credential from Supabase
 */
export async function deleteEmailCredential(id) {
  if (!id) throw new Error("Credential ID is required for deletion.");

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

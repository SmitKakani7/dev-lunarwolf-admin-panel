"use client";
import React, { useState, useEffect, useRef } from "react";
import styles from "../emails.module.scss";
import {
  Send,
  Eye,
  Plus,
  Paperclip,
  Upload,
  FileSpreadsheet,
  X,
  Sparkles,
  CheckCircle2,
  Code,
  FileText,
  Filter,
  Download,
  Mail,
  Users,
  Layers,
  Inbox,
  Server,
  Trash2,
  FlaskConical,
  ShieldCheck
} from "lucide-react";
import UploadRecipientsModal from "./UploadRecipientsModal";
import TemplatePreviewModal from "./TemplatePreviewModal";
import { toast } from "sonner";

const AUDIENCE_FILTERS = [
  { label: "Active Users (active)", value: "active" },
  { label: "All Users (all_users)", value: "all_users" },
  { label: "All Users (all)", value: "all" },
  { label: "Inactive Users (inactive)", value: "inactive" },
  { label: "Email Verified Users (verified)", value: "verified" },
  { label: "Email Unverified Users (unverified)", value: "unverified" },
  { label: "Phone Verified Users (phone_verified)", value: "phone_verified" },
  { label: "Phone Unverified Users (phone_unverified)", value: "phone_unverified" },
  { label: "Approved Users (approved)", value: "approved" },
  { label: "Pending Users (pending)", value: "pending" },
  { label: "Rejected Users (rejected)", value: "rejected" },
  { label: "Traders (Trader Role)", value: "Trader" },
  { label: "Admins (Admin Role)", value: "Admin" },
  { label: "Custom Filter / Role Name...", value: "custom" }
];

export default function SendEmailTab({
  templates = [],
  credentials = [],
  selectedTemplateFromGrid = null,
  onSendEmail,
  isSending = false
}) {
  // Modal Open State (Form opens in center on button click)
  const [isComposeModalOpen, setIsComposeModalOpen] = useState(false);

  // Form State
  const [subject, setSubject] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState("none");
  const [selectedCredentialId, setSelectedCredentialId] = useState("none");
  const [contentType, setContentType] = useState("html"); // 'html' | 'plain'
  const [htmlMessage, setHtmlMessage] = useState("");
  const [plainTextMessage, setPlainTextMessage] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("active");
  const [customFilterQuery, setCustomFilterQuery] = useState("");
  const [emails, setEmails] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [variables, setVariables] = useState([]);
  const [uploadedRecipients, setUploadedRecipients] = useState([]);

  // Modals
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showSimulationModal, setShowSimulationModal] = useState(false);
  const [simulationData, setSimulationData] = useState(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [errors, setErrors] = useState({});

  const templateIframeRef = useRef(null);
  const fileInputRef = useRef(null);

  // If a template was picked from the grid, auto-open compose modal with template loaded
  useEffect(() => {
    if (selectedTemplateFromGrid) {
      setSelectedTemplateId(selectedTemplateFromGrid.id);
      setSubject(selectedTemplateFromGrid.subject || "");
      setHtmlMessage(selectedTemplateFromGrid.html_content || "");
      setPlainTextMessage(selectedTemplateFromGrid.plain_text || "");
      setIsComposeModalOpen(true);
    }
  }, [selectedTemplateFromGrid]);

  // Handle template dropdown selection change
  const handleTemplateChange = (e) => {
    const tId = e.target.value;
    setSelectedTemplateId(tId);

    if (tId === "none") {
      // Keep custom message
    } else {
      const found = templates.find((t) => String(t.id) === String(tId));
      if (found) {
        setSubject(found.subject || "");
        setHtmlMessage(found.html_content || "");
        setPlainTextMessage(found.plain_text || "");
        toast.info(`Loaded "${found.name}" template into email!`);
      }
    }
  };

  // Update iframe preview when template or html changes
  const activeTemplate = templates.find((t) => String(t.id) === String(selectedTemplateId));

  useEffect(() => {
    if (templateIframeRef.current && isComposeModalOpen) {
      const doc = templateIframeRef.current.contentDocument || templateIframeRef.current.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <base target="_blank">
              <style>
                * { box-sizing: border-box; }
                body { 
                  margin: 0; 
                  padding: 16px; 
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                  background: #ffffff;
                }
              </style>
            </head>
            <body>
              ${htmlMessage || "<div style='color:#94a3b8;padding:20px;text-align:center;'>No message content yet</div>"}
            </body>
          </html>
        `);
        doc.close();
      }
    }
  }, [htmlMessage, selectedTemplateId, isComposeModalOpen]);

  // Handle recipients uploaded via modal
  const handleApplyRecipients = (recipients) => {
    setUploadedRecipients(recipients);
    toast.success(`Loaded ${recipients.length} recipients for dispatch`);
  };

  // Dynamic variables management
  const handleAddVariable = () => {
    setVariables((prev) => [...prev, { id: Date.now(), key: "", value: "" }]);
  };

  const handleVariableChange = (id, field, val) => {
    setVariables((prev) =>
      prev.map((v) => (v.id === id ? { ...v, [field]: val } : v))
    );
  };

  const handleRemoveVariable = (id) => {
    setVariables((prev) => prev.filter((v) => v.id !== id));
  };

  // Attachments handler
  const handleAttachmentChange = (e) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setAttachments((prev) => [...prev, ...filesArray]);
    }
  };

  const removeAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Handle Form Submit to POST /api/v1/users/send-email
  const handleSend = async (e) => {
    e.preventDefault();
    const newErrors = {};

    const trimmedEmails = emails.trim();
    const effectiveFilter = audienceFilter === "custom" ? customFilterQuery.trim() : audienceFilter;

    // Either a filter OR an email must be provided
    if (!effectiveFilter && !trimmedEmails) {
      newErrors.filter = "Please select an audience filter or enter recipient email(s)";
    }

    if (selectedTemplateId === "none") {
      if (!subject.trim()) newErrors.subject = "Subject is required";
      const messageContent = contentType === "html" ? htmlMessage : plainTextMessage;
      if (!messageContent.trim()) {
        newErrors.message = "Message body content is required";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("Please complete all required fields.");
      return;
    }

    setErrors({});

    // Build variables map
    const variablesObj = {};
    variables.forEach((v) => {
      if (v.key && v.key.trim()) variablesObj[v.key.trim()] = v.value || "";
    });

    // Resolve chosen credential & provider (e.g. microsoft)
    const selectedCred = (credentials || []).find((c) => c.id === selectedCredentialId);
    let resolvedProvider = undefined;
    if (selectedCredentialId === "microsoft_default") {
      resolvedProvider = "microsoft";
    } else if (selectedCred) {
      resolvedProvider =
        selectedCred.provider ||
        (selectedCred.ms_client_id || selectedCred.ms_sender_email ? "microsoft" : undefined);
    }

    // When emails are entered, filter must be blank ("") according to API specification
    const payload = {
      provider: resolvedProvider,
      body_type: contentType === "html" ? "html" : "plain",
      filter: trimmedEmails ? "" : (effectiveFilter || ""),
      emails: trimmedEmails || "",
      template_id: selectedTemplateId !== "none" ? selectedTemplateId : undefined,
      subject: subject.trim() || undefined,
      body: contentType === "html" ? htmlMessage : plainTextMessage,
      htmlContent: htmlMessage,
      attachments: attachments,
      credential_id:
        selectedCredentialId !== "none" && selectedCredentialId !== "microsoft_default"
          ? selectedCredentialId
          : undefined,
      variables: Object.keys(variablesObj).length > 0 ? variablesObj : undefined
    };

    if (onSendEmail) {
      const result = await onSendEmail(payload);
      if (result?.success) {
        setIsComposeModalOpen(false);
        setSubject("");
        setEmails("");
        setAudienceFilter("active");
        setCustomFilterQuery("");
        setHtmlMessage("");
        setPlainTextMessage("");
        setSelectedTemplateId("none");
        setSelectedCredentialId("none");
        setAttachments([]);
      }
    }
  };

  // Handle Dry-Run Simulation (dry_run=true as in Microsoft Graph simulation curl)
  const handleDryRunSimulation = async () => {
    const newErrors = {};
    const trimmedEmails = emails.trim();
    const effectiveFilter = audienceFilter === "custom" ? customFilterQuery.trim() : audienceFilter;

    if (!effectiveFilter && !trimmedEmails) {
      newErrors.filter = "Please select an audience filter or enter recipient email(s)";
    }

    if (selectedTemplateId === "none") {
      if (!subject.trim()) newErrors.subject = "Subject is required";
      const messageContent = contentType === "html" ? htmlMessage : plainTextMessage;
      if (!messageContent.trim()) {
        newErrors.message = "Message body content is required";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("Please complete required fields before simulating.");
      return;
    }

    setErrors({});
    setIsSimulating(true);

    const variablesObj = {};
    variables.forEach((v) => {
      if (v.key && v.key.trim()) variablesObj[v.key.trim()] = v.value || "";
    });

    const selectedCred = (credentials || []).find((c) => c.id === selectedCredentialId);
    let resolvedProvider = undefined;
    if (selectedCredentialId === "microsoft_default") {
      resolvedProvider = "microsoft";
    } else if (selectedCred) {
      resolvedProvider =
        selectedCred.provider ||
        (selectedCred.ms_client_id || selectedCred.ms_sender_email ? "microsoft" : undefined);
    }

    const payload = {
      provider: resolvedProvider,
      body_type: contentType === "html" ? "html" : "plain",
      filter: trimmedEmails ? "" : (effectiveFilter || ""),
      emails: trimmedEmails || "",
      dry_run: true,
      template_id: selectedTemplateId !== "none" ? selectedTemplateId : undefined,
      subject: subject.trim() || undefined,
      body: contentType === "html" ? htmlMessage : plainTextMessage,
      htmlContent: htmlMessage,
      attachments: attachments,
      credential_id:
        selectedCredentialId !== "none" && selectedCredentialId !== "microsoft_default"
          ? selectedCredentialId
          : undefined,
      variables: Object.keys(variablesObj).length > 0 ? variablesObj : undefined
    };

    try {
      if (onSendEmail) {
        const result = await onSendEmail(payload);
        if (result?.success) {
          setSimulationData({
            provider: resolvedProvider || "Default System Mailer",
            filter: effectiveFilter || (trimmedEmails ? "Specific Recipient Emails" : "all_users"),
            emails: trimmedEmails,
            subject: subject.trim() || "(Template Subject)",
            attachmentCount: attachments.length,
            resultData: result.data
          });
          setShowSimulationModal(true);
        }
      }
    } catch (err) {
      console.error("Simulation error:", err);
      toast.error(err.message || "Simulation failed");
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className={styles.sendEmailTabWrapper}>
      {/* Top Title Banner with "+ Compose Email" Button */}
      <div className={styles.tabHeadingBar}>
        <div>
          <h1 className={styles.pageMainTitle}>Send Email</h1>
          <p className={styles.pageMainSubtitle}>
            Compose and dispatch emails to your users via the backend dispatch service
          </p>
        </div>

        <button
          type="button"
          className={styles.createTemplateBtn}
          onClick={() => setIsComposeModalOpen(true)}
        >
          <Plus size={16} />
          <span>Compose Email</span>
        </button>
      </div>

      {/* Overview Cards & Quick Action Hero */}
      <div className={styles.sendEmailOverviewGrid}>
        <div className={styles.overviewFeatureCard}>
          <div className={styles.cardIconCircle}>
            <Mail size={22} color="var(--primary)" />
          </div>
          <h3>Automated & Targeted Delivery</h3>
          <p>
            Filter by user activity, email verification, approval state, or user roles with merge tag personalization.
          </p>
          <button
            type="button"
            className={styles.overviewCardBtn}
            onClick={() => setIsComposeModalOpen(true)}
          >
            <Send size={14} /> Open Compose Window
          </button>
        </div>

        <div className={styles.overviewFeatureCard}>
          <div className={styles.cardIconCircle}>
            <Layers size={22} color="var(--primary)" />
          </div>
          <h3>Database Email Templates</h3>
          <p>
            Pass registered `template_id` directly to render dynamic template designs stored in Supabase.
          </p>
          <div className={styles.cardStatBadge}>
            <strong>{templates.length}</strong> Templates Available
          </div>
        </div>

        <div className={styles.overviewFeatureCard}>
          <div className={styles.cardIconCircle}>
            <Filter size={22} color="var(--primary)" />
          </div>
          <h3>Audience Segment Filtering</h3>
          <p>
            Presets for `active`, `verified`, `approved`, `Trader`, `Admin`, or custom role expressions.
          </p>
          <div className={styles.cardStatBadge}>
            POST /api/v1/users/send-email Ready
          </div>
        </div>
      </div>

      {/* Center Compose Email Modal */}
      {isComposeModalOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsComposeModalOpen(false)}>
          <div className={styles.composeModalContainer} onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className={styles.formModalHeader}>
              <div className={styles.headerLeft}>
                <h2>Compose Email</h2>
                <p className={styles.subhead}>
                  Dispatch emails to targeted audience groups or using template designs
                </p>
              </div>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setIsComposeModalOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSend} className={styles.composeModalBody}>
              {/* Audience Filter Field (Required by backend API) */}
              <div className={styles.formGroup}>
                <div className={styles.labelWithInfo}>
                  <label className={styles.fieldLabel}>
                    <Filter size={14} color="var(--primary)" />
                    <span>Target Audience Filter <span className={styles.required}>*</span></span>
                  </label>
                  <span className={styles.apiReadyBadge}>API Filter</span>
                </div>

                <div className={styles.filterControlRow}>
                  <select
                    value={audienceFilter}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAudienceFilter(val);
                      if (val) {
                        setEmails("");
                      }
                      if (errors.filter) setErrors({ ...errors, filter: null });
                    }}
                    className={styles.selectField}
                  >
                    {audienceFilter === "" && (
                      <option value="">-- None (Sending to Specific Email) --</option>
                    )}
                    {AUDIENCE_FILTERS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>

                  {audienceFilter === "custom" && (
                    <input
                      type="text"
                      placeholder="e.g. Trader, VIP, active, etc."
                      value={customFilterQuery}
                      onChange={(e) => {
                        setCustomFilterQuery(e.target.value);
                        if (errors.filter) setErrors({ ...errors, filter: null });
                      }}
                      className={styles.inputField}
                    />
                  )}
                </div>
                {errors.filter && <span className={styles.errorText}>{errors.filter}</span>}
                <div className={styles.fieldHint}>
                  Presets: <code>active</code>, <code>all</code>, <code>inactive</code>, <code>verified</code>, <code>Trader</code>, <code>Admin</code>
                </div>
              </div>

              {/* Sender Credential Profile */}
              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>
                  <Server size={14} color="var(--primary)" />
                  <span>Sender Profile / Mail Server</span>
                </label>
                <select
                  value={selectedCredentialId}
                  onChange={(e) => setSelectedCredentialId(e.target.value)}
                  className={styles.selectField}
                >
                  <option value="none">Default System Mailer (Auto)</option>
                  <option value="microsoft_default">Microsoft 365 (Default Profile via Graph API)</option>
                  {(credentials || []).map((cred) => {
                    const isM365 = cred.provider === "microsoft" || cred.ms_sender_email || cred.ms_client_id;
                    if (!isM365) return null;
                    const email = cred.ms_sender_email || cred.from_email || "N/A";
                    return (
                      <option key={cred.id} value={cred.id}>
                        [Microsoft 365] {cred.name} ({email})
                      </option>
                    );
                  })}
                </select>
                <div className={styles.fieldHint}>
                  Choose Microsoft 365 profile or leave as default system server.
                </div>
              </div>

              {/* Specific Recipient Emails (emails from curl) */}
              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>
                  <Mail size={14} color="var(--primary)" />
                  <span>Specific Recipient Email(s) (Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. user1@example.com, user2@example.com (Leave empty to use audience filter)"
                  value={emails}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEmails(val);
                    if (val.trim()) {
                      setAudienceFilter("");
                      setCustomFilterQuery("");
                    } else {
                      setAudienceFilter("active");
                    }
                    if (errors.filter) setErrors({ ...errors, filter: null });
                  }}
                  className={styles.inputField}
                />
                <div className={styles.fieldHint}>
                  Optional comma-separated email addresses to send directly to specific users.
                </div>
              </div>

              {/* Template Dynamic Variables ({{variable_name}}) */}
              <div className={styles.formGroup}>
                <div className={styles.labelWithInfo}>
                  <label className={styles.fieldLabel}>
                    <Sparkles size={14} color="var(--primary)" />
                    <span>Template Dynamic Variables ({`{{{variable_name}}}`})</span>
                  </label>
                  <button
                    type="button"
                    className={styles.apiReadyBadge}
                    style={{ cursor: "pointer", border: "1px solid var(--primary)", background: "rgba(var(--primary-rgb), 0.08)" }}
                    onClick={handleAddVariable}
                  >
                    <Plus size={12} /> Add Variable
                  </button>
                </div>

                {variables.length === 0 ? (
                  <div className={styles.fieldsGrid}>
                    <input
                      type="text"
                      placeholder="Variable Key (e.g. promo_code)"
                      className={styles.inputField}
                      disabled
                    />
                    <input
                      type="text"
                      placeholder="Variable Value (e.g. SUMMER2026)"
                      className={styles.inputField}
                      disabled
                    />
                  </div>
                ) : (
                  variables.map((v) => (
                    <div key={v.id} className={styles.fieldsGrid} style={{ marginBottom: "8px", gridTemplateColumns: "1fr 1fr 40px", alignItems: "center" }}>
                      <input
                        type="text"
                        placeholder="Variable Key (e.g. promo_code)"
                        value={v.key}
                        onChange={(e) => handleVariableChange(v.id, "key", e.target.value)}
                        className={styles.inputField}
                      />
                      <input
                        type="text"
                        placeholder="Variable Value (e.g. SUMMER2026)"
                        value={v.value}
                        onChange={(e) => handleVariableChange(v.id, "value", e.target.value)}
                        className={styles.inputField}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveVariable(v.id)}
                        style={{
                          width: "38px", height: "38px", display: "flex", alignItems: "center", justifyContent: "center",
                          background: "#141414", border: "1px solid #262626", borderRadius: "8px",
                          color: "#ef4444", cursor: "pointer"
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Use Database Template (template_id) */}
              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>Use Database Template (Optional)</label>
                <select
                  value={selectedTemplateId}
                  onChange={handleTemplateChange}
                  className={styles.selectField}
                >
                  <option value="none">None (Custom Subject & Body)</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category || "General"})
                    </option>
                  ))}
                </select>
                <div className={styles.fieldHint}>
                  Select a template to pass its <code>template_id</code> to the backend.
                </div>
              </div>

              {/* Subject */}
              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>
                  Subject {selectedTemplateId === "none" && <span className={styles.required}>*</span>}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Welcome to Lunar Wolf, {first_name}!"
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (errors.subject) setErrors({ ...errors, subject: null });
                  }}
                  className={`${styles.inputField} ${errors.subject ? styles.inputError : ""}`}
                />
                {errors.subject && <span className={styles.errorText}>{errors.subject}</span>}
                <div className={styles.fieldHint}>
                  Supports dynamic placeholders like <code>{`{first_name}`}</code>, <code>{`{name}`}</code>, <code>{`{email}`}</code>
                </div>
              </div>

              {/* Message Content Section */}
              <div className={styles.messageContentWrapper}>
                {/* HTML Content vs Plain Text Toggle */}
                <div className={styles.contentHeaderRow}>
                  <div className={styles.segmentedToggle}>
                    <button
                      type="button"
                      className={contentType === "html" ? styles.activeSeg : ""}
                      onClick={() => setContentType("html")}
                    >
                      <Code size={14} />
                      <span>HTML Content</span>
                    </button>
                    <button
                      type="button"
                      className={contentType === "plain" ? styles.activeSeg : ""}
                      onClick={() => setContentType("plain")}
                    >
                      <FileText size={14} />
                      <span>Plain Text</span>
                    </button>
                  </div>

                  {contentType === "html" && (
                    <button
                      type="button"
                      className={styles.previewPopupBtn}
                      onClick={() => setShowPreviewModal(true)}
                      disabled={!htmlMessage}
                    >
                      <Eye size={14} />
                      <span>Full Screen Preview</span>
                    </button>
                  )}
                </div>

                {/* If a template is selected, show banner */}
                {selectedTemplateId !== "none" && activeTemplate && (
                  <div className={styles.selectedTemplateBanner}>
                    <div className={styles.templateInfoLeft}>
                      <Sparkles size={16} color="var(--primary)" />
                      <span>
                        Loaded Template: <strong>{activeTemplate.name}</strong> (ID: {activeTemplate.id})
                      </span>
                    </div>
                    <div className={styles.templateInfoRight}>
                      <span className={styles.categoryPill}>{activeTemplate.category || "Template"}</span>
                    </div>
                  </div>
                )}

                {/* Textarea or Split Preview */}
                {contentType === "html" ? (
                  <div className={styles.htmlEditorContainer}>
                    <textarea
                      value={htmlMessage}
                      onChange={(e) => {
                        setHtmlMessage(e.target.value);
                        if (errors.message) setErrors({ ...errors, message: null });
                      }}
                      placeholder="Write your HTML message body here... Supports {first_name}, {name}, {email}"
                      className={styles.messageTextarea}
                      rows={8}
                    />

                    {/* Inline Live Mini-Preview */}
                    {htmlMessage && (
                      <div className={styles.liveMessagePreviewBox}>
                        <div className={styles.livePreviewHeader}>
                          <Eye size={13} color="var(--primary)" />
                          <span>Live Message Preview</span>
                        </div>
                        <div className={styles.livePreviewIframeContainer}>
                          <iframe
                            ref={templateIframeRef}
                            title="Live Compose Preview"
                            className={styles.composeLiveIframe}
                            sandbox="allow-same-origin"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className={styles.plainTextEditorContainer}>
                    <textarea
                      value={plainTextMessage}
                      onChange={(e) => {
                        setPlainTextMessage(e.target.value);
                        if (errors.message) setErrors({ ...errors, message: null });
                      }}
                      placeholder="Write your plain text message body here..."
                      className={styles.messageTextarea}
                      rows={8}
                    />
                  </div>
                )}

                {errors.message && <span className={styles.errorText}>{errors.message}</span>}
              </div>

              {/* Attachment Section (PDF, Document, Images) */}
              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>
                  <Paperclip size={14} />
                  <span>Attachment (PDF, CSV, Image)</span>
                </label>

                <div className={styles.attachmentDropArea}>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAttachmentChange}
                    className={styles.hiddenFileInput}
                    accept=".pdf,.doc,.docx,.csv,.xlsx,.png,.jpg,.jpeg,application/pdf"
                  />
                  <button
                    type="button"
                    className={styles.uploadAttachBtn}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>Upload PDF / Attachment Document</span>
                  </button>

                  {attachments.length > 0 && (
                    <div className={styles.attachmentChips}>
                      {attachments.map((file, idx) => (
                        <div key={idx} className={styles.attachmentChip}>
                          <span className={styles.chipFileName}>{file.name}</span>
                          <span className={styles.chipFileSize}>
                            ({(file.size / 1024).toFixed(1)} KB)
                          </span>
                          <button
                            type="button"
                            className={styles.removeChipBtn}
                            onClick={() => removeAttachment(idx)}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Form Footer Actions */}
              <div className={styles.composeFormFooter}>
                <div className={styles.footerLeftNote}>
                  <span className={styles.recipientsCountInfo}>
                    <CheckCircle2 size={15} color="var(--success)" />
                    Target:{" "}
                    <strong>
                      {emails.trim()
                        ? `${emails.split(",").filter((e) => e.trim()).length} email(s)`
                        : audienceFilter === "custom"
                          ? customFilterQuery || "Custom"
                          : audienceFilter || "None"}
                    </strong>
                  </span>
                </div>

                <div className={styles.footerRightButtons}>
                  <button
                    type="button"
                    className={styles.outlineActionBtn}
                    onClick={() => {
                      setSubject("");
                      setEmails("");
                      setAudienceFilter("active");
                      setCustomFilterQuery("");
                      setHtmlMessage("");
                      setPlainTextMessage("");
                      setSelectedTemplateId("none");
                      setAttachments([]);
                      toast.info("Form cleared.");
                    }}
                  >
                    Clear
                  </button>

                  <button
                    type="button"
                    className={styles.dryRunBtn}
                    onClick={handleDryRunSimulation}
                    disabled={isSending || isSimulating}
                    title="Simulate recipients, template resolution, and Microsoft configuration without sending emails"
                  >
                    <FlaskConical size={15} />
                    <span>{isSimulating ? "Simulating..." : "Dry-Run Simulation"}</span>
                  </button>

                  <button
                    type="submit"
                    className={styles.sendPrimaryBtn}
                    disabled={isSending || isSimulating}
                  >
                    <Send size={16} />
                    <span>{isSending ? "Dispatching..." : "Send Email"}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dry-Run Simulation Results Modal */}
      {showSimulationModal && simulationData && (
        <div className={styles.modalOverlay} onClick={() => setShowSimulationModal(false)}>
          <div className={styles.simulationModalContainer} onClick={(e) => e.stopPropagation()}>
            <div className={styles.formModalHeader}>
              <div className={styles.headerLeft}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <FlaskConical size={20} color="#38bdf8" />
                  <h2>Dry-Run Simulation Report</h2>
                </div>
                <p className={styles.subhead}>
                  Preview recipients, template resolution, and Microsoft configuration without sending emails.
                </p>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setShowSimulationModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.simulationModalBody}>
              <div className={styles.simStatusBanner}>
                <CheckCircle2 size={18} color="var(--success)" />
                <div>
                  <strong>Simulation Passed Successfully</strong>
                  <p>All configurations, permissions, and templates resolved with zero errors.</p>
                </div>
              </div>

              <div className={styles.simDetailsGrid}>
                <div className={styles.simDetailCard}>
                  <span className={styles.simCardLabel}>Provider Engine</span>
                  <strong className={styles.simCardValue}>
                    {simulationData.provider === "microsoft"
                      ? "Microsoft Graph API (Azure M365)"
                      : simulationData.provider}
                  </strong>
                </div>

                <div className={styles.simDetailCard}>
                  <span className={styles.simCardLabel}>Audience Target</span>
                  <strong className={styles.simCardValue}>
                    {simulationData.emails
                      ? `${simulationData.emails.split(",").length} Recipient(s)`
                      : `Filter: ${simulationData.filter}`}
                  </strong>
                </div>

                <div className={styles.simDetailCard}>
                  <span className={styles.simCardLabel}>Subject Line</span>
                  <strong className={styles.simCardValue} style={{ wordBreak: "break-all" }}>
                    {simulationData.subject}
                  </strong>
                </div>

                <div className={styles.simDetailCard}>
                  <span className={styles.simCardLabel}>Attachments</span>
                  <strong className={styles.simCardValue}>
                    {simulationData.attachmentCount > 0
                      ? `${simulationData.attachmentCount} Attachment Document(s)`
                      : "None"}
                  </strong>
                </div>
              </div>

              <div className={styles.simNoticeBox}>
                <ShieldCheck size={16} color="#38bdf8" />
                <span>
                  <strong>Dry-Run Guarantee:</strong> No actual emails were sent to any users during this simulation.
                </span>
              </div>
            </div>

            <div className={styles.formModalFooter}>
              <button
                type="button"
                className={styles.outlineActionBtn}
                onClick={() => setShowSimulationModal(false)}
              >
                Close Preview
              </button>
              <button
                type="button"
                className={styles.primaryActionBtn}
                onClick={() => {
                  setShowSimulationModal(false);
                  handleSend({ preventDefault: () => {} });
                }}
                disabled={isSending}
              >
                <Send size={15} />
                <span>Proceed to Send Real Email</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Preview Modal */}
      {showPreviewModal && (
        <TemplatePreviewModal
          template={{
            name: subject || "Custom Email Preview",
            subject: subject || "No Subject",
            html_content: htmlMessage,
            plain_text: plainTextMessage,
            category: "Draft"
          }}
          onClose={() => setShowPreviewModal(false)}
        />
      )}
    </div>
  );
}

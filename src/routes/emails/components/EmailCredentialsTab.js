"use client";
import React, { useState, useEffect } from "react";
import styles from "../emails.module.scss";
import {
  Search,
  Plus,
  Key,
  Server,
  Mail,
  Check,
  X,
  Edit2,
  Trash2,
  ShieldCheck,
  Eye,
  EyeOff,
  Globe,
  Sparkles,
  Send,
  Star,
  Copy
} from "lucide-react";
import DeleteModal from "@/components/deleteModal";

function MicrosoftLogo({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 23 23" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="10.5" height="10.5" fill="#F25022" />
      <rect x="12.5" width="10.5" height="10.5" fill="#7FBA00" />
      <rect y="12.5" width="10.5" height="10.5" fill="#00A4EF" />
      <rect x="12.5" y="12.5" width="10.5" height="10.5" fill="#FFB900" />
    </svg>
  );
}

export default function EmailCredentialsTab({
  credentials = [],
  loading = false,
  saving = false,
  deleting = false,
  testingCredential = false,
  settingDefault = false,
  onFetchCredentials,
  onCreateCredential,
  onUpdateCredential,
  onDeleteCredential,
  onTestCredential,
  onSetDefaultCredential
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCred, setEditingCred] = useState(null);
  const [deletingCred, setDeletingCred] = useState(null);
  const [testingCred, setTestingCred] = useState(null);
  const [settingDefaultId, setSettingDefaultId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const handleCopyText = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  useEffect(() => {
    onFetchCredentials({ search: searchTerm });
  }, [searchTerm, onFetchCredentials]);

  const handleOpenCreate = () => {
    setEditingCred(null);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (cred) => {
    setEditingCred(cred);
    setFormModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (deletingCred) {
      const res = await onDeleteCredential(deletingCred.id);
      if (res?.success) setDeletingCred(null);
    }
  };

  const handleSetDefault = async (credId) => {
    if (!onSetDefaultCredential) return;
    setSettingDefaultId(credId);
    try {
      await onSetDefaultCredential(credId);
    } finally {
      setSettingDefaultId(null);
    }
  };

  return (
    <div className={styles.templatesTabWrapper}>
      {/* Top Header Bar */}
      <div className={styles.templatesHeaderBar}>
        <div className={styles.headerTitleGroup}>
          <div className={styles.titleWithBadge}>
            <h1 className={styles.pageMainTitle}>Email Credentials</h1>
            <span className={styles.profileCountBadge}>
              {credentials.length} {credentials.length === 1 ? "Profile" : "Profiles"}
            </span>
          </div>
          <p className={styles.pageMainSubtitle}>
            Configure Microsoft 365 (OAuth) sender profiles for outgoing emails.
          </p>
        </div>

        <div className={styles.headerRightActions}>
          <div className={styles.searchBoxWrapper}>
            <Search size={16} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search credentials..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>

          <button
            type="button"
            className={styles.createTemplateBtn}
            onClick={handleOpenCreate}
          >
            <Plus size={16} />
            <span>Add Email Credential</span>
          </button>
        </div>
      </div>

      {/* Grid of Credentials */}
      {loading ? (
        <div className={styles.loadingSkeletonGrid}>
          {[1, 2, 3].map((n) => (
            <div key={n} className={styles.skeletonCard} />
          ))}
        </div>
      ) : credentials.length > 0 ? (
        <div className={styles.credentialsGrid}>
          {credentials.map((cred) => {
            const isM365 =
              cred.provider === "microsoft" ||
              Boolean(cred.ms_sender_email) ||
              Boolean(cred.ms_client_id) ||
              Boolean(cred.smtp_host?.includes("office365"));

            const senderEmail = cred.ms_sender_email || cred.from_email || "";
            const fromName = cred.from_name || "Lunar Wolf";

            return (
              <div
                key={cred.id}
                className={`${styles.credentialCard} ${isM365 ? styles.msCard : ""} ${
                  cred.is_default ? styles.isDefaultCard : ""
                }`}
              >
                <div className={styles.credCardHeader}>
                  <div className={styles.credTitleGroup}>
                    <div className={`${styles.credIconWrap} ${isM365 ? styles.msIconWrap : ""}`}>
                      {isM365 ? (
                        <MicrosoftLogo size={20} />
                      ) : (
                        <Server size={18} className={styles.credIcon} />
                      )}
                    </div>
                    <div className={styles.credTitleTextWrap}>
                      <h3 className={styles.credName} title={cred.name}>{cred.name}</h3>
                      <div className={styles.credSubtitleRow}>
                        <span className={styles.credHostSub}>
                          {isM365
                            ? "Microsoft 365 (OAuth 2.0)"
                            : cred.smtp_host
                            ? `${cred.smtp_host}:${cred.smtp_port || 587}`
                            : "Outgoing Mail Profile"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.credBadgeGroup}>
                    {cred.is_default && (
                      <span className={styles.defaultBadge}>
                        <Sparkles size={11} />
                        <span>Default</span>
                      </span>
                    )}

                    {isM365 && (
                      <span className={styles.msBadge}>
                        <MicrosoftLogo size={11} />
                        <span>M365</span>
                      </span>
                    )}

                    <span
                      className={`${styles.statusBadge} ${
                        cred.is_active ? styles.activeBadge : styles.inactiveBadge
                      }`}
                    >
                      {cred.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className={styles.credBody}>
                  {/* Sender Email Row */}
                  <div className={styles.credFieldRow}>
                    <div className={styles.fieldLabelGroup}>
                      <Mail size={14} className={styles.fieldIcon} />
                      <span className={styles.fieldLabel}>From Email:</span>
                    </div>
                    <div className={styles.fieldValGroup}>
                      <span className={styles.fieldVal} title={senderEmail || "—"}>
                        {senderEmail || "—"}
                      </span>
                      {senderEmail && (
                        <button
                          type="button"
                          className={styles.copyBtn}
                          onClick={() => handleCopyText(senderEmail, `email-${cred.id}`)}
                          title="Copy Email"
                        >
                          {copiedKey === `email-${cred.id}` ? (
                            <Check size={12} color="var(--success)" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* From Name Row */}
                  <div className={styles.credFieldRow}>
                    <div className={styles.fieldLabelGroup}>
                      <ShieldCheck size={14} className={styles.fieldIcon} />
                      <span className={styles.fieldLabel}>From Name:</span>
                    </div>
                    <div className={styles.fieldValGroup}>
                      <span className={styles.fieldVal}>{fromName}</span>
                    </div>
                  </div>

                  {/* Azure Client ID (if present) */}
                  {isM365 && cred.ms_client_id && (
                    <div className={styles.credFieldRow}>
                      <div className={styles.fieldLabelGroup}>
                        <Key size={14} className={styles.fieldIcon} />
                        <span className={styles.fieldLabel}>Client ID:</span>
                      </div>
                      <div className={styles.fieldValGroup}>
                        <span className={styles.fieldValMonospace} title={cred.ms_client_id}>
                          {cred.ms_client_id.length > 14
                            ? `${cred.ms_client_id.slice(0, 8)}...${cred.ms_client_id.slice(-4)}`
                            : cred.ms_client_id}
                        </span>
                        <button
                          type="button"
                          className={styles.copyBtn}
                          onClick={() => handleCopyText(cred.ms_client_id, `client-${cred.id}`)}
                          title="Copy Client ID"
                        >
                          {copiedKey === `client-${cred.id}` ? (
                            <Check size={12} color="var(--success)" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Azure Tenant ID (if present) */}
                  {isM365 && cred.ms_tenant_id && (
                    <div className={styles.credFieldRow}>
                      <div className={styles.fieldLabelGroup}>
                        <Globe size={14} className={styles.fieldIcon} />
                        <span className={styles.fieldLabel}>Tenant ID:</span>
                      </div>
                      <div className={styles.fieldValGroup}>
                        <span className={styles.fieldValMonospace} title={cred.ms_tenant_id}>
                          {cred.ms_tenant_id.length > 14
                            ? `${cred.ms_tenant_id.slice(0, 8)}...${cred.ms_tenant_id.slice(-4)}`
                            : cred.ms_tenant_id}
                        </span>
                        <button
                          type="button"
                          className={styles.copyBtn}
                          onClick={() => handleCopyText(cred.ms_tenant_id, `tenant-${cred.id}`)}
                          title="Copy Tenant ID"
                        >
                          {copiedKey === `tenant-${cred.id}` ? (
                            <Check size={12} color="var(--success)" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* SMTP Host (if present and not M365) */}
                  {!isM365 && cred.smtp_host && (
                    <div className={styles.credFieldRow}>
                      <div className={styles.fieldLabelGroup}>
                        <Server size={14} className={styles.fieldIcon} />
                        <span className={styles.fieldLabel}>Host:</span>
                      </div>
                      <div className={styles.fieldValGroup}>
                        <span className={styles.fieldValMonospace}>
                          {cred.smtp_host}:{cred.smtp_port || 587}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className={styles.credCardFooter}>
                  {!cred.is_default && onSetDefaultCredential && (
                    <button
                      type="button"
                      className={styles.setDefaultBannerBtn}
                      onClick={() => handleSetDefault(cred.id)}
                      disabled={settingDefault || settingDefaultId === cred.id}
                      title="Set as System Default sender for notifications & broadcasts"
                    >
                      <Star size={13} />
                      <span>
                        {settingDefaultId === cred.id || (settingDefault && cred.id === settingDefaultId)
                          ? "Setting Default..."
                          : "Set as Default Sender"}
                      </span>
                    </button>
                  )}

                  <div className={styles.credActionBtnGroup}>
                    {onTestCredential && (
                      <button
                        type="button"
                        className={`${styles.credActionBtn} ${styles.credTestAction}`}
                        onClick={() => setTestingCred(cred)}
                        title="Send a test email using this profile"
                      >
                        <Send size={13} />
                        <span>Test</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className={`${styles.credActionBtn} ${styles.credEditAction}`}
                      onClick={() => handleOpenEdit(cred)}
                      title="Edit credential details"
                    >
                      <Edit2 size={13} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      className={`${styles.credActionBtn} ${styles.credDeleteAction}`}
                      onClick={() => setDeletingCred(cred)}
                      title="Delete credential"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className={styles.emptyStateBox}>
          <div className={styles.emptyIconCircle}>
            <Mail size={32} color="var(--primary)" />
          </div>
          <h3>No Email Credentials Found</h3>
          <p>
            {searchTerm
              ? `No credentials matched "${searchTerm}".`
              : "Add Microsoft 365 sender details to send emails from your own domain."}
          </p>
          <div className={styles.emptyActions}>
            <button
              type="button"
              className={styles.primaryActionBtn}
              onClick={handleOpenCreate}
            >
              <Plus size={15} />
              <span>Add Credential</span>
            </button>
          </div>
        </div>
      )}

      {/* Credential Form Modal (Add / Edit) */}
      {formModalOpen && (
        <CredentialFormModal
          isOpen={formModalOpen}
          onClose={() => setFormModalOpen(false)}
          onSave={async (data) => {
            if (editingCred) {
              const res = await onUpdateCredential(editingCred.id, data);
              if (res?.success) setFormModalOpen(false);
            } else {
              const res = await onCreateCredential(data);
              if (res?.success) setFormModalOpen(false);
            }
          }}
          onTestCredential={onTestCredential}
          editData={editingCred}
          isLoading={saving}
          isTesting={testingCredential}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingCred && (
        <DeleteModal
          title="Delete Email Credential"
          description={
            <p>
              Are you sure you want to delete credential &quot;{deletingCred.name}&quot;? This
              action cannot be undone.
            </p>
          }
          onClose={() => setDeletingCred(null)}
          onDelete={handleConfirmDelete}
          isLoading={deleting}
        />
      )}

      {/* Test Credential Modal */}
      {testingCred && (
        <TestCredentialModal
          credential={testingCred}
          isOpen={Boolean(testingCred)}
          onClose={() => setTestingCred(null)}
          onSendTest={async (recipientEmail) => {
            if (onTestCredential) {
              const res = await onTestCredential({
                recipient_email: recipientEmail,
                credential_id: testingCred.id
              });
              if (res?.success) setTestingCred(null);
            }
          }}
          isLoading={testingCredential}
        />
      )}
    </div>
  );
}

/**
 * Quick Test Modal for an existing saved credential
 * Hits POST /api/v1/admin/email-credentials/test with { recipient_email, credential_id }
 */
function TestCredentialModal({
  credential,
  isOpen,
  onClose,
  onSendTest,
  isLoading = false
}) {
  const [recipientEmail, setRecipientEmail] = useState("");
  const [error, setError] = useState(null);

  if (!isOpen || !credential) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const email = recipientEmail.trim();
    if (!email) {
      setError("Recipient email address is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    onSendTest(email);
  };

  const isM365 =
    credential.provider === "microsoft" ||
    Boolean(credential.ms_sender_email) ||
    Boolean(credential.ms_client_id);

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.testModalContainer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.formModalHeader}>
          <div className={styles.headerLeft}>
            <h2>Test Email Credential</h2>
            <p className={styles.subhead}>
              Dispatch a test email using &quot;{credential.name}&quot; (Microsoft 365)
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.formModalBody}>
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              Recipient Email <span className={styles.required}>*</span>
            </label>
            <input
              type="email"
              placeholder="e.g. admin@yourdomain.com"
              value={recipientEmail}
              onChange={(e) => {
                setRecipientEmail(e.target.value);
                if (error) setError(null);
              }}
              autoFocus
              className={`${styles.inputField} ${error ? styles.inputError : ""}`}
            />
            {error && <span className={styles.errorText}>{error}</span>}
            <span className={styles.fieldHint} style={{ fontSize: "12px", color: "#9ca3af", marginTop: "4px" }}>
              A diagnostic test email will be sent via API to verify authentication & delivery.
            </span>
          </div>

          <div
            className={styles.formModalFooter}
            style={{
              padding: "16px 0 0",
              background: "none",
              borderTop: "1px solid #1f1f1f",
              marginTop: "8px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <button type="button" className={styles.outlineActionBtn} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className={styles.primaryActionBtn}
              disabled={isLoading}
              style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
            >
              <Send size={14} />
              <span>{isLoading ? "Sending..." : "Send Test Email"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * Add / Edit Modal with inline test connection capability
 */
function CredentialFormModal({
  isOpen,
  onClose,
  onSave,
  onTestCredential,
  editData = null,
  isLoading = false,
  isTesting = false
}) {
  const [provider, setProvider] = useState("microsoft");

  // Common fields
  const [name, setName] = useState(editData?.name || "");
  const [fromName, setFromName] = useState(editData?.from_name || "");
  const [isDefault, setIsDefault] = useState(Boolean(editData?.is_default));
  const [isActive, setIsActive] = useState(editData?.is_active ?? true);

  // Microsoft 365 fields
  const [msSenderEmail, setMsSenderEmail] = useState(
    editData?.ms_sender_email || editData?.from_email || ""
  );
  const [msTenantId, setMsTenantId] = useState(editData?.ms_tenant_id || "");
  const [msClientId, setMsClientId] = useState(editData?.ms_client_id || "");
  const [msClientSecret, setMsClientSecret] = useState(editData?.ms_client_secret || "");

  // Custom SMTP fields (commented out)
  /*
  const [fromEmail, setFromEmail] = useState(editData?.from_email || "");
  const [smtpHost, setSmtpHost] = useState(editData?.smtp_host || "");
  const [smtpPort, setSmtpPort] = useState(editData?.smtp_port || 587);
  const [smtpUser, setSmtpUser] = useState(editData?.smtp_user || "");
  const [smtpPassword, setSmtpPassword] = useState(editData?.smtp_password || "");
  */

  // Inline Test Email
  const [testRecipientEmail, setTestRecipientEmail] = useState("");
  const [showTestInput, setShowTestInput] = useState(false);

  // UI state
  const [showSecret, setShowSecret] = useState(false);
  const [errors, setErrors] = useState({});

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
  };

  const getFormData = () => {
    const data = {
      name: name.trim(),
      provider: "microsoft",
      from_name: fromName.trim(),
      from_email: msSenderEmail.trim(),
      ms_tenant_id: msTenantId.trim(),
      ms_client_id: msClientId.trim(),
      ms_sender_email: msSenderEmail.trim(),
      is_default: Boolean(isDefault),
      is_active: Boolean(isActive)
    };
    if (msClientSecret && msClientSecret.trim()) {
      data.ms_client_secret = msClientSecret.trim();
    }
    return data;

    /* Custom SMTP submission commented out:
    const smtpData = {
      name: name.trim(),
      provider: "smtp",
      from_name: fromName.trim(),
      from_email: fromEmail.trim(),
      smtp_host: smtpHost.trim(),
      smtp_port: Number(smtpPort) || 587,
      smtp_user: smtpUser.trim(),
      is_default: Boolean(isDefault),
      is_active: Boolean(isActive)
    };
    if (smtpPassword) {
      smtpData.smtp_password = smtpPassword;
    }
    return smtpData;
    */
  };

  const validateForm = () => {
    const newErrors = {};

    if (!name.trim()) newErrors.name = "Profile name is required";

    if (!msSenderEmail.trim()) {
      newErrors.msSenderEmail = "Sender email is required";
    } else if (!validateEmail(msSenderEmail)) {
      newErrors.msSenderEmail = "Please enter a valid email address";
    }
    if (!msTenantId.trim()) newErrors.msTenantId = "Azure Tenant ID is required";
    if (!msClientId.trim()) newErrors.msClientId = "Azure Client ID is required";
    // Secret is required only on initial creation; optional on edit (rotate)
    if (!editData && !msClientSecret.trim()) {
      newErrors.msClientSecret = "Azure Client Secret is required";
    }

    /* Custom SMTP validation commented out:
    if (!fromEmail.trim()) {
      newErrors.fromEmail = "From email is required";
    } else if (!validateEmail(fromEmail)) {
      newErrors.fromEmail = "Please enter a valid email address";
    }
    if (!smtpHost.trim()) newErrors.smtpHost = "SMTP Host is required";
    if (!smtpPort) newErrors.smtpPort = "SMTP Port is required";
    */

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    onSave(getFormData());
  };

  const handleTestFromForm = async () => {
    if (!validateForm()) return;

    if (!showTestInput) {
      setShowTestInput(true);
      return;
    }

    const testEmail = testRecipientEmail.trim();
    if (!testEmail) {
      setErrors((prev) => ({ ...prev, testEmail: "Enter a test recipient email" }));
      return;
    }
    if (!validateEmail(testEmail)) {
      setErrors((prev) => ({ ...prev, testEmail: "Enter a valid recipient email" }));
      return;
    }
    setErrors((prev) => ({ ...prev, testEmail: null }));

    if (onTestCredential) {
      if (editData?.id) {
        // Test existing saved credential (curl 2)
        await onTestCredential({
          recipient_email: testEmail,
          credential_id: editData.id
        });
      } else {
        // Test unsaved on-the-fly credential (curl 1)
        const payload = getFormData();
        await onTestCredential({
          recipient_email: testEmail,
          ...payload
        });
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.credentialModalContainer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.formModalHeader}>
          <div className={styles.headerLeft}>
            <h2>{editData ? "Edit Email Credential" : "Add Email Credential"}</h2>
            <p className={styles.subhead}>
              Configure Microsoft 365 OAuth sender profile
              {/* or custom mail server sender profile */}
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.formModalBody}>
          {/* Provider Switcher Segmented Control */}
          <div className={styles.providerSwitchContainer}>
            <button
              type="button"
              className={`${styles.providerSwitchBtn} ${styles.providerSwitchBtnActive} ${styles.providerMsActive}`}
              onClick={() => {
                setProvider("microsoft");
                setErrors({});
              }}
            >
              <MicrosoftLogo size={18} />
              <span>Microsoft 365</span>
            </button>

            {/* Custom SMTP switch button commented out
            <button
              type="button"
              className={`${styles.providerSwitchBtn} ${
                provider === "smtp" ? styles.providerSwitchBtnActive : ""
              }`}
              onClick={() => {
                setProvider("smtp");
                setErrors({});
              }}
            >
              <Server size={18} />
              <span>Custom SMTP</span>
            </button>
            */}
          </div>

          {/* Profile Name & Sender Name */}
          <div className={styles.fieldsGrid}>
            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>
                Profile Name <span className={styles.required}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Official Microsoft 365"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors({ ...errors, name: null });
                }}
                className={`${styles.inputField} ${errors.name ? styles.inputError : ""}`}
              />
              {errors.name && <span className={styles.errorText}>{errors.name}</span>}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>From Sender Name</label>
              <input
                type="text"
                placeholder="e.g. Lunar Wolf Support"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className={styles.inputField}
              />
            </div>
          </div>

          {/* Microsoft 365 Provider Fields */}
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              Sender Email (Microsoft 365) <span className={styles.required}>*</span>
            </label>
            <input
              type="email"
              placeholder="support@yourdomain.com"
              value={msSenderEmail}
              onChange={(e) => {
                setMsSenderEmail(e.target.value);
                if (errors.msSenderEmail) setErrors({ ...errors, msSenderEmail: null });
              }}
              className={`${styles.inputField} ${
                errors.msSenderEmail ? styles.inputError : ""
              }`}
            />
            {errors.msSenderEmail && (
              <span className={styles.errorText}>{errors.msSenderEmail}</span>
            )}
          </div>

          <div className={styles.fieldsGrid}>
            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>
                Azure Tenant ID <span className={styles.required}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 8f6b4d32-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={msTenantId}
                onChange={(e) => {
                  setMsTenantId(e.target.value);
                  if (errors.msTenantId) setErrors({ ...errors, msTenantId: null });
                }}
                className={`${styles.inputField} ${
                  errors.msTenantId ? styles.inputError : ""
                }`}
              />
              {errors.msTenantId && (
                <span className={styles.errorText}>{errors.msTenantId}</span>
              )}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>
                Azure Client ID <span className={styles.required}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. 1a2b3c4d-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                value={msClientId}
                onChange={(e) => {
                  setMsClientId(e.target.value);
                  if (errors.msClientId) setErrors({ ...errors, msClientId: null });
                }}
                className={`${styles.inputField} ${
                  errors.msClientId ? styles.inputError : ""
                }`}
              />
              {errors.msClientId && (
                <span className={styles.errorText}>{errors.msClientId}</span>
              )}
            </div>
          </div>

          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              Azure Client Secret{" "}
              {editData ? (
                <span style={{ fontSize: "11px", color: "#9ca3af", fontWeight: 400 }}>
                  (Leave blank to keep existing secret)
                </span>
              ) : (
                <span className={styles.required}>*</span>
              )}
            </label>
            <div className={styles.passwordInputWrap}>
              <input
                type={showSecret ? "text" : "password"}
                placeholder={
                  editData ? "Leave blank to keep current secret" : "••••••••••••••••••••••••"
                }
                value={msClientSecret}
                onChange={(e) => {
                  setMsClientSecret(e.target.value);
                  if (errors.msClientSecret) setErrors({ ...errors, msClientSecret: null });
                }}
                className={`${styles.inputField} ${
                  errors.msClientSecret ? styles.inputError : ""
                }`}
              />
              <button
                type="button"
                className={styles.toggleEyeBtn}
                onClick={() => setShowSecret(!showSecret)}
                tabIndex={-1}
              >
                {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.msClientSecret && (
              <span className={styles.errorText}>{errors.msClientSecret}</span>
            )}
          </div>

          {/* Custom SMTP Form Fields (Commented Out)
          {provider === "smtp" && (
            <>
              <div className={styles.fieldsGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>
                    From Email <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="email"
                    placeholder="smtp-mailer@example.com"
                    value={fromEmail}
                    onChange={(e) => {
                      setFromEmail(e.target.value);
                      if (errors.fromEmail) setErrors({ ...errors, fromEmail: null });
                    }}
                    className={`${styles.inputField} ${errors.fromEmail ? styles.inputError : ""}`}
                  />
                  {errors.fromEmail && (
                    <span className={styles.errorText}>{errors.fromEmail}</span>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>
                    SMTP Host <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="smtp.gmail.com / smtp.mailgun.org"
                    value={smtpHost}
                    onChange={(e) => {
                      setSmtpHost(e.target.value);
                      if (errors.smtpHost) setErrors({ ...errors, smtpHost: null });
                    }}
                    className={`${styles.inputField} ${errors.smtpHost ? styles.inputError : ""}`}
                  />
                  {errors.smtpHost && (
                    <span className={styles.errorText}>{errors.smtpHost}</span>
                  )}
                </div>
              </div>

              <div className={styles.fieldsGrid}>
                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>
                    SMTP Port <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="number"
                    placeholder="587 or 465"
                    value={smtpPort}
                    onChange={(e) => {
                      setSmtpPort(e.target.value);
                      if (errors.smtpPort) setErrors({ ...errors, smtpPort: null });
                    }}
                    className={`${styles.inputField} ${errors.smtpPort ? styles.inputError : ""}`}
                  />
                  {errors.smtpPort && (
                    <span className={styles.errorText}>{errors.smtpPort}</span>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.fieldLabel}>SMTP Username</label>
                  <input
                    type="text"
                    placeholder="admin@example.com"
                    value={smtpUser}
                    onChange={(e) => setSmtpUser(e.target.value)}
                    className={styles.inputField}
                  />
                </div>
              </div>

              <div className={styles.formGroup}>
                <label className={styles.fieldLabel}>SMTP Password / App Key</label>
                <div className={styles.passwordInputWrap}>
                  <input
                    type={showSecret ? "text" : "password"}
                    placeholder="••••••••••••"
                    value={smtpPassword}
                    onChange={(e) => setSmtpPassword(e.target.value)}
                    className={styles.inputField}
                  />
                  <button
                    type="button"
                    className={styles.toggleEyeBtn}
                    onClick={() => setShowSecret(!showSecret)}
                    tabIndex={-1}
                  >
                    {showSecret ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </>
          )}
          */}

          {/* Options Row: Default Sender & Active Status */}
          <div className={styles.formOptionsRow}>
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
              />
              <span>Set as Default Sender Profile</span>
            </label>

            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>Active Profile</span>
            </label>
          </div>

          {/* Optional Inline Test Section */}
          {showTestInput && (
            <div
              style={{
                marginTop: "12px",
                padding: "12px 14px",
                background: "rgba(14, 165, 233, 0.08)",
                border: "1px solid rgba(14, 165, 233, 0.25)",
                borderRadius: "8px",
                display: "flex",
                flexDirection: "column",
                gap: "8px"
              }}
            >
              <label
                className={styles.fieldLabel}
                style={{ color: "#38bdf8", display: "flex", alignItems: "center", gap: "6px" }}
              >
                <Send size={13} />
                <span>Recipient Email for Live Diagnostic Test</span>
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="email"
                  placeholder="admin@yourdomain.com"
                  value={testRecipientEmail}
                  onChange={(e) => setTestRecipientEmail(e.target.value)}
                  className={styles.inputField}
                  style={{ flex: 1 }}
                />
                <button
                  type="button"
                  className={styles.testBtnInForm}
                  onClick={handleTestFromForm}
                  disabled={isTesting}
                >
                  <Send size={13} />
                  <span>{isTesting ? "Testing..." : "Send Test"}</span>
                </button>
              </div>
              {errors.testEmail && (
                <span className={styles.errorText}>{errors.testEmail}</span>
              )}
            </div>
          )}

          {/* Modal Footer Actions */}
          <div
            className={styles.formModalFooter}
            style={{
              padding: "16px 0 0",
              background: "none",
              borderTop: "1px solid #1f1f1f",
              marginTop: "12px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <div style={{ display: "flex", gap: "10px" }}>
              <button type="button" className={styles.outlineActionBtn} onClick={onClose}>
                Cancel
              </button>

              {onTestCredential && (
                <button
                  type="button"
                  className={styles.testBtnInForm}
                  disabled={isLoading || isTesting}
                  onClick={handleTestFromForm}
                  title="Test sending an email before saving"
                >
                  <Send size={13} />
                  <span>{isTesting ? "Testing..." : "Test Connection"}</span>
                </button>
              )}
            </div>

            <button type="submit" className={styles.primaryActionBtn} disabled={isLoading || isTesting}>
              {isLoading ? "Saving..." : editData ? "Update Credential" : "Save Credential"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

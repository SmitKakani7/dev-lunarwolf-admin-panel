"use client";
import React, { useState, useEffect } from "react";
import styles from "../emails.module.scss";
import { Search, Plus, Key, Server, Mail, Check, X, Edit2, Trash2, ShieldCheck, AlertCircle } from "lucide-react";
import DeleteModal from "@/components/deleteModal";

export default function EmailCredentialsTab({
  credentials = [],
  loading = false,
  saving = false,
  deleting = false,
  onFetchCredentials,
  onCreateCredential,
  onUpdateCredential,
  onDeleteCredential
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCred, setEditingCred] = useState(null);
  const [deletingCred, setDeletingCred] = useState(null);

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

  return (
    <div className={styles.templatesTabWrapper}>
      {/* Top Header Bar */}
      <div className={styles.templatesHeaderBar}>
        <div className={styles.headerTitleGroup}>
          <h1 className={styles.pageMainTitle}>Email Credentials (SMTP)</h1>
          <p className={styles.pageMainSubtitle}>
            Configure custom SMTP mail servers and sender email profiles.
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
            <span>Add SMTP Credential</span>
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
          {credentials.map((cred) => (
            <div key={cred.id} className={styles.credentialCard}>
              <div className={styles.credCardHeader}>
                <div className={styles.credTitleGroup}>
                  <div className={styles.credIconWrap}>
                    <Server size={18} className={styles.credIcon} />
                  </div>
                  <div>
                    <h3 className={styles.credName}>{cred.name}</h3>
                    <span className={styles.credHostSub}>
                      {cred.smtp_host}:{cred.smtp_port}
                    </span>
                  </div>
                </div>

                <span
                  className={`${styles.statusBadge} ${cred.is_active ? styles.activeBadge : styles.inactiveBadge
                    }`}
                >
                  {cred.is_active ? "Active" : "Inactive"}
                </span>
              </div>

              <div className={styles.credBody}>
                <div className={styles.credFieldRow}>
                  <Mail size={14} className={styles.fieldIcon} />
                  <span className={styles.fieldLabel}>From Email:</span>
                  <span className={styles.fieldVal}>{cred.from_email || "—"}</span>
                </div>

                <div className={styles.credFieldRow}>
                  <ShieldCheck size={14} className={styles.fieldIcon} />
                  <span className={styles.fieldLabel}>From Name:</span>
                  <span className={styles.fieldVal}>{cred.from_name || "—"}</span>
                </div>

                <div className={styles.credFieldRow}>
                  <Key size={14} className={styles.fieldIcon} />
                  <span className={styles.fieldLabel}>SMTP User:</span>
                  <span className={styles.fieldVal}>{cred.smtp_user || "—"}</span>
                </div>
              </div>

              <div className={styles.cardFooter}>
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => handleOpenEdit(cred)}
                >
                  <Edit2 size={14} />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  className={`${styles.actionBtn} ${styles.deleteAction}`}
                  onClick={() => setDeletingCred(cred)}
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.emptyStateBox}>
          <div className={styles.emptyIconCircle}>
            <Server size={32} color="#18C98B" />
          </div>
          <h3>No SMTP Credentials Found</h3>
          <p>
            {searchTerm
              ? `No credentials matched "${searchTerm}".`
              : "Add your custom SMTP server details to send emails from your own domain."}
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

      {/* Credential Form Modal */}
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
          editData={editingCred}
          isLoading={saving}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingCred && (
        <DeleteModal
          title="Delete SMTP Credential"
          description={
            <p>Are you sure you want to delete credential &quot;{deletingCred.name}&quot;? This action cannot be undone.</p>
          }
          onClose={() => setDeletingCred(null)}
          onDelete={handleConfirmDelete}
          isLoading={deleting}
        />
      )}
    </div>
  );
}

function CredentialFormModal({ isOpen, onClose, onSave, editData = null, isLoading = false }) {
  const [name, setName] = useState(editData?.name || "");
  const [smtpHost, setSmtpHost] = useState(editData?.smtp_host || "");
  const [smtpPort, setSmtpPort] = useState(editData?.smtp_port || 587);
  const [smtpUser, setSmtpUser] = useState(editData?.smtp_user || "");
  const [smtpPassword, setSmtpPassword] = useState(editData?.smtp_password || "");
  const [fromEmail, setFromEmail] = useState(editData?.from_email || "");
  const [fromName, setFromName] = useState(editData?.from_name || "");
  const [isActive, setIsActive] = useState(editData?.is_active ?? true);
  const [errors, setErrors] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!name.trim()) newErrors.name = "Credential name is required";
    if (!smtpHost.trim()) newErrors.smtpHost = "SMTP Host is required";
    if (!fromEmail.trim()) newErrors.fromEmail = "From Email is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      name: name.trim(),
      smtp_host: smtpHost.trim(),
      smtp_port: Number(smtpPort) || 587,
      smtp_user: smtpUser.trim(),
      smtp_password: smtpPassword,
      from_email: fromEmail.trim(),
      from_name: fromName.trim(),
      is_active: isActive
    });
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.credentialModalContainer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.formModalHeader}>
          <div className={styles.headerLeft}>
            <h2>{editData ? "Edit SMTP Credential" : "Add SMTP Credential"}</h2>
            <p className={styles.subhead}>
              Configure custom mail server connection and sender profile
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.formModalBody}>
          <div className={styles.formGroup}>
            <label className={styles.fieldLabel}>
              Profile Name <span className={styles.required}>*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Support Mailer, Marketing SMTP"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors({ ...errors, name: null });
              }}
              className={`${styles.inputField} ${errors.name ? styles.inputError : ""}`}
            />
            {errors.name && <span className={styles.errorText}>{errors.name}</span>}
          </div>

          <div className={styles.fieldsGrid}>
            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>
                From Email <span className={styles.required}>*</span>
              </label>
              <input
                type="email"
                placeholder="support@example.com"
                value={fromEmail}
                onChange={(e) => {
                  setFromEmail(e.target.value);
                  if (errors.fromEmail) setErrors({ ...errors, fromEmail: null });
                }}
                className={`${styles.inputField} ${errors.fromEmail ? styles.inputError : ""}`}
              />
              {errors.fromEmail && <span className={styles.errorText}>{errors.fromEmail}</span>}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>From Sender Name</label>
              <input
                type="text"
                placeholder="e.g. ChronosX Support"
                value={fromName}
                onChange={(e) => setFromName(e.target.value)}
                className={styles.inputField}
              />
            </div>
          </div>

          <div className={styles.fieldsGrid}>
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
              {errors.smtpHost && <span className={styles.errorText}>{errors.smtpHost}</span>}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>SMTP Port</label>
              <input
                type="number"
                placeholder="587 or 465"
                value={smtpPort}
                onChange={(e) => setSmtpPort(e.target.value)}
                className={styles.inputField}
              />
            </div>
          </div>

          <div className={styles.fieldsGrid}>
            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>SMTP Username</label>
              <input
                type="text"
                placeholder="admin@rejoice.com"
                value={smtpUser}
                onChange={(e) => setSmtpUser(e.target.value)}
                className={styles.inputField}
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>SMTP Password / App Key</label>
              <input
                type="password"
                placeholder="••••••••"
                value={smtpPassword}
                onChange={(e) => setSmtpPassword(e.target.value)}
                className={styles.inputField}
              />
            </div>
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
            <button type="submit" className={styles.primaryActionBtn} disabled={isLoading}>
              {isLoading ? "Saving..." : "Save Credential"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

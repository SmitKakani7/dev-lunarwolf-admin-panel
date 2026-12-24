"use client";
import React, { useState, useRef, useEffect } from "react";
import styles from "../emails.module.scss";
import { X, Code, Eye, FileText, Layout } from "lucide-react";

const CATEGORIES = [
  "General",
  "Product Directory",
  "B2B SaaS",
  "Internal Communication",
  "Events & Webinars",
  "Onboarding",
  "Promotional",
  "Newsletter",
  "Transactional"
];

export default function TemplateFormModal({
  isOpen,
  onClose,
  onSave,
  editData = null,
  isLoading = false
}) {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("General");
  const [description, setDescription] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [plainText, setPlainText] = useState("");
  const [editorTab, setEditorTab] = useState("split"); // 'split' | 'code' | 'preview'
  const [errors, setErrors] = useState({});

  const iframeRef = useRef(null);

  // Initialize or reset form
  useEffect(() => {
    if (editData) {
      setName(editData.name || "");
      setSubject(editData.subject || "");
      setCategory(editData.category || "General");
      setDescription(editData.description || "");
      setHtmlContent(editData.html_content || "");
      setPlainText(editData.plain_text || "");
    } else {
      setName("");
      setSubject("");
      setCategory("General");
      setDescription("");
      setHtmlContent("");
      setPlainText("");
    }
    setErrors({});
  }, [editData, isOpen]);

  // Update live preview iframe
  useEffect(() => {
    if (iframeRef.current && (editorTab === "split" || editorTab === "preview")) {
      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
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
                  padding: 12px; 
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                  background: #0c0c0c;
                  color: #ffffff;
                }
              </style>
            </head>
            <body>
              ${htmlContent || "<div style='text-align:center;padding:40px;color:#94a3b8;'>Type HTML content on the left to see live preview</div>"}
            </body>
          </html>
        `);
        doc.close();
      }
    }
  }, [htmlContent, editorTab]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!name.trim()) newErrors.name = "Template name is required";
    if (!subject.trim()) newErrors.subject = "Subject line is required";
    if (!htmlContent.trim()) newErrors.htmlContent = "HTML content is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload = {
      name: name.trim(),
      subject: subject.trim(),
      category: category.trim(),
      description: description.trim(),
      html_content: htmlContent.trim(),
      plain_text: plainText.trim()
    };

    onSave(payload);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.formModalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.formModalHeader}>
          <div className={styles.headerLeft}>
            <h2>{editData ? "Edit Email Template" : "Create Email Template"}</h2>
            <p className={styles.subhead}>
              {editData ? "Update your saved email template design" : "Design a reusable HTML template for email campaigns"}
            </p>
          </div>

          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className={styles.formModalBody}>
          {/* Metadata Row */}
          <div className={styles.fieldsGrid}>
            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>
                Template Name <span className={styles.required}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Welcome Email, Product Update"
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
              <label className={styles.fieldLabel}>
                Default Subject Line <span className={styles.required}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Welcome to Lunar Wolf!"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  if (errors.subject) setErrors({ ...errors, subject: null });
                }}
                className={`${styles.inputField} ${errors.subject ? styles.inputError : ""}`}
              />
              {errors.subject && <span className={styles.errorText}>{errors.subject}</span>}
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={styles.selectField}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.fieldLabel}>Description (Optional)</label>
              <input
                type="text"
                placeholder="Brief description of this template's use case"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={styles.inputField}
              />
            </div>
          </div>

          {/* HTML & Preview Editor Section */}
          <div className={styles.editorSection}>
            <div className={styles.editorHeader}>
              <div className={styles.editorHeaderLeft}>
                <label className={styles.fieldLabel}>
                  Template HTML Content <span className={styles.required}>*</span>
                </label>
                <span className={styles.editorTip}>Responsive HTML with inline CSS styling</span>
              </div>

              {/* View layout tabs */}
              <div className={styles.segmentedToggle}>
                <button
                  type="button"
                  className={editorTab === "split" ? styles.activeSeg : ""}
                  onClick={() => setEditorTab("split")}
                >
                  <Layout size={14} />
                  <span>Split View</span>
                </button>
                <button
                  type="button"
                  className={editorTab === "code" ? styles.activeSeg : ""}
                  onClick={() => setEditorTab("code")}
                >
                  <Code size={14} />
                  <span>HTML Code</span>
                </button>
                <button
                  type="button"
                  className={editorTab === "preview" ? styles.activeSeg : ""}
                  onClick={() => setEditorTab("preview")}
                >
                  <Eye size={14} />
                  <span>Live Preview</span>
                </button>
              </div>
            </div>

            {/* Split / Editor Workspace */}
            <div className={`${styles.editorWorkspace} ${styles[editorTab]}`}>
              {(editorTab === "split" || editorTab === "code") && (
                <div className={styles.codePane}>
                  <div className={styles.paneHeader}>
                    <Code size={13} color="var(--primary)" />
                    <span>HTML Source Code</span>
                  </div>
                  <textarea
                    value={htmlContent}
                    onChange={(e) => {
                      setHtmlContent(e.target.value);
                      if (errors.htmlContent) setErrors({ ...errors, htmlContent: null });
                    }}
                    placeholder="Enter complete HTML code here (e.g. <html>...<body>...</body></html>)..."
                    className={styles.codeTextarea}
                    spellCheck={false}
                  />
                  {errors.htmlContent && <span className={styles.errorText}>{errors.htmlContent}</span>}
                </div>
              )}

              {(editorTab === "split" || editorTab === "preview") && (
                <div className={styles.previewPane}>
                  <div className={styles.paneHeader}>
                    <Eye size={13} color="var(--primary)" />
                    <span>Live Real-time Preview</span>
                  </div>
                  <div className={styles.previewFrameWrapper}>
                    <iframe
                      ref={iframeRef}
                      title="Live Realtime Preview"
                      className={styles.livePreviewIframe}
                      sandbox="allow-same-origin"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Plain Text Fallback Area */}
          <div className={styles.plainTextSection}>
            <label className={styles.fieldLabel}>
              <FileText size={14} />
              <span>Plain Text Fallback (Optional)</span>
            </label>
            <textarea
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              placeholder="Plain text fallback version for email clients that do not support HTML..."
              className={styles.plainTextArea}
              rows={3}
            />
          </div>

          {/* Footer Actions */}
          <div className={styles.formModalFooter}>
            <button
              type="button"
              className={styles.outlineActionBtn}
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={styles.primaryActionBtn}
              disabled={isLoading}
            >
              {isLoading ? "Saving..." : editData ? "Update Template" : "Create Template"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

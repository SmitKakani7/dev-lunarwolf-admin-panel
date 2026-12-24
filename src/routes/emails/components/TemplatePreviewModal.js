"use client";
import React, { useState, useRef, useEffect } from "react";
import styles from "../emails.module.scss";
import { X, Monitor, Smartphone, Tablet, Code, FileText, Copy, Check, Send } from "lucide-react";
import { toast } from "sonner";

export default function TemplatePreviewModal({
  template,
  onClose,
  onEdit,
  onUseInCompose
}) {
  const [device, setDevice] = useState("desktop"); // 'desktop' | 'tablet' | 'mobile'
  const [viewMode, setViewMode] = useState("preview"); // 'preview' | 'html' | 'text'
  const [copied, setCopied] = useState(false);
  const iframeRef = useRef(null);

  useEffect(() => {
    if (viewMode === "preview" && iframeRef.current && template?.html_content) {
      const doc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <base target="_blank">
              <style>
                * { box-sizing: border-box; }
                body { 
                  margin: 0; 
                  padding: 16px; 
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                  background: #0c0c0c;
                  color: #ffffff;
                }
              </style>
            </head>
            <body>
              ${template.html_content}
            </body>
          </html>
        `);
        doc.close();
      }
    }
  }, [template?.html_content, viewMode, device]);

  const handleCopyHtml = () => {
    if (template?.html_content) {
      navigator.clipboard.writeText(template.html_content);
      setCopied(true);
      toast.success("HTML code copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!template) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.previewModalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Modal Top Bar */}
        <div className={styles.previewModalHeader}>
          <div className={styles.headerLeft}>
            <h2>{template.name}</h2>
            {template.category && (
              <span className={styles.categoryBadge}>{template.category}</span>
            )}
            <span className={styles.subjectPreview}>Subject: {template.subject}</span>
          </div>

          {/* Device & Mode Switchers */}
          <div className={styles.controlsBar}>
            {viewMode === "preview" && (
              <div className={styles.segmentedToggle}>
                <button
                  type="button"
                  className={device === "desktop" ? styles.activeSeg : ""}
                  onClick={() => setDevice("desktop")}
                  title="Desktop Preview (650px)"
                >
                  <Monitor size={15} />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  className={device === "tablet" ? styles.activeSeg : ""}
                  onClick={() => setDevice("tablet")}
                  title="Tablet Preview (500px)"
                >
                  <Tablet size={15} />
                  <span>Tablet</span>
                </button>
                <button
                  type="button"
                  className={device === "mobile" ? styles.activeSeg : ""}
                  onClick={() => setDevice("mobile")}
                  title="Mobile Preview (375px)"
                >
                  <Smartphone size={15} />
                  <span>Mobile</span>
                </button>
              </div>
            )}

            <div className={styles.segmentedToggle}>
              <button
                type="button"
                className={viewMode === "preview" ? styles.activeSeg : ""}
                onClick={() => setViewMode("preview")}
              >
                <span>Visual</span>
              </button>
              <button
                type="button"
                className={viewMode === "html" ? styles.activeSeg : ""}
                onClick={() => setViewMode("html")}
              >
                <Code size={14} />
                <span>HTML</span>
              </button>
              <button
                type="button"
                className={viewMode === "text" ? styles.activeSeg : ""}
                onClick={() => setViewMode("text")}
              >
                <FileText size={14} />
                <span>Plain Text</span>
              </button>
            </div>

            <button type="button" className={styles.closeBtn} onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className={styles.previewModalBody}>
          {viewMode === "preview" && (
            <div className={`${styles.deviceFrame} ${styles[device]}`}>
              <iframe
                ref={iframeRef}
                title="Full Preview"
                className={styles.fullIframe}
                sandbox="allow-same-origin"
              />
            </div>
          )}

          {viewMode === "html" && (
            <div className={styles.codeContainer}>
              <div className={styles.codeHeader}>
                <span>HTML Source Code</span>
                <button type="button" className={styles.copyBtn} onClick={handleCopyHtml}>
                  {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
                  <span>{copied ? "Copied" : "Copy Code"}</span>
                </button>
              </div>
              <pre className={styles.codeBlock}>
                <code>{template.html_content}</code>
              </pre>
            </div>
          )}

          {viewMode === "text" && (
            <div className={styles.textContainer}>
              <div className={styles.textHeader}>
                <span>Plain Text Fallback</span>
              </div>
              <pre className={styles.textBlock}>
                {template.plain_text || "No plain text version provided."}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className={styles.previewModalFooter}>
          <div className={styles.footerLeft}>
            {template.created_at && (
              <span className={styles.timestamp}>
                Created: {new Date(template.created_at).toLocaleDateString()}
              </span>
            )}
          </div>
          <div className={styles.footerRight}>
            {onEdit && (
              <button
                type="button"
                className={styles.outlineActionBtn}
                onClick={() => {
                  onClose();
                  onEdit(template);
                }}
              >
                Edit Template
              </button>
            )}
            {onUseInCompose && (
              <button
                type="button"
                className={styles.primaryActionBtn}
                onClick={() => {
                  onClose();
                  onUseInCompose(template);
                }}
              >
                <Send size={14} />
                <span>Use in Compose Email</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

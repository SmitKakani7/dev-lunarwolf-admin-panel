"use client";
import React, { useRef, useEffect } from "react";
import styles from "../emails.module.scss";
import { Edit2, Trash2, Eye, Send, FileText } from "lucide-react";

export default function TemplateCard({
  template,
  onEdit,
  onDelete,
  onPreview,
  onUseInCompose
}) {
  const iframeRef = useRef(null);

  // Safely write HTML to iframe for isolated original thumbnail rendering without white border
  useEffect(() => {
    if (iframeRef.current && template?.html_content) {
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
                html, body { 
                  margin: 0 !important; 
                  padding: 0 !important; 
                  background: #080808 !important;
                  background-color: #080808 !important;
                  color: #ffffff;
                  overflow: hidden !important;
                  scrollbar-width: none !important;
                  -ms-overflow-style: none !important;
                  width: 100% !important;
                  height: 100% !important;
                }
                html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar {
                  display: none !important;
                  width: 0 !important;
                  height: 0 !important;
                }
                /* Ensure template container and wrapper tables stretch edge-to-edge seamlessly */
                body > table,
                body > div,
                .container,
                .wrapper,
                .email-container,
                [class*="container"] {
                  width: 100% !important;
                  max-width: 100% !important;
                  min-width: 100% !important;
                  margin: 0 !important;
                  border-radius: 0 !important;
                  box-sizing: border-box !important;
                }
                table {
                  border-collapse: collapse !important;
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
  }, [template?.html_content]);

  return (
    <div className={styles.templateCard}>
      {/* Top Header with Template Title */}
      <div className={styles.cardHeader}>
        <div className={styles.titleInfo}>
          <h3 className={styles.templateTitle} title={template.name}>
            {template.name || "Untitled Template"}
          </h3>
          {template.category && (
            <span className={styles.categoryBadge}>{template.category}</span>
          )}
        </div>
      </div>

      {/* Center Live Original Preview Window */}
      <div className={styles.previewContainer} onClick={() => onPreview(template)}>
        <div className={styles.previewOverlay}>
          <button className={styles.previewHoverBtn} type="button">
            <Eye size={15} /> Quick Preview
          </button>
        </div>
        <iframe
          ref={iframeRef}
          title={template.name}
          className={styles.previewIframe}
          sandbox="allow-same-origin"
          scrolling="no"
          tabIndex={-1}
        />
      </div>

      {/* Card Subject Line */}
      {template.subject && (
        <div className={styles.cardSubjectLine} title={template.subject}>
          <FileText size={12} className={styles.subjectIcon} />
          <span>{template.subject}</span>
        </div>
      )}

      {/* Bottom Footer Actions */}
      <div className={styles.cardFooter}>
        <button
          type="button"
          className={styles.actionBtn}
          onClick={() => onEdit(template)}
          title="Edit Template"
        >
          <Edit2 size={14} />
          <span>Edit</span>
        </button>

        <button
          type="button"
          className={`${styles.actionBtn} ${styles.deleteAction}`}
          onClick={() => onDelete(template)}
          title="Delete Template"
        >
          <Trash2 size={14} />
          <span>Delete</span>
        </button>

        {onUseInCompose && (
          <button
            type="button"
            className={`${styles.actionBtn} ${styles.useBtn}`}
            onClick={() => onUseInCompose(template)}
            title="Use this template in compose email"
          >
            <Send size={13} />
            <span>Use</span>
          </button>
        )}
      </div>
    </div>
  );
}

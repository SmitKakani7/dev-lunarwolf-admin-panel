"use client";
import React, { useState, useRef, useEffect } from "react";
import { ArrowUpRight, Download, FileText, FileSpreadsheet } from "lucide-react";
import styles from "./metricCard.module.scss";

/**
 * MetricCard — reusable KPI card
 *
 * Props:
 *  title         {string}
 *  value         {string|number}
 *  sub           {string}
 *  type          {string} — CSS modifier class
 *  icon          {React component} — lucide icon
 *  onClick       {function}
 *  onDownload    {function} — single export handler fallback
 *  onExportPDF   {function} — export card list data to PDF
 *  onExportExcel {function} — export card list data to Excel
 */
export default function MetricCard({
  title,
  value,
  sub,
  type = "primary",
  icon: Icon,
  onClick,
  onDownload,
  onExportPDF,
  onExportExcel,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  const hasExportOptions = onExportPDF || onExportExcel || onDownload;

  return (
    <div
      className={`${styles.metricCard} ${styles[type]}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
    >
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{title}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", position: "relative" }} ref={menuRef}>
          {hasExportOptions && (
            <button
              type="button"
              className={styles.downloadBtn}
              title={`Export ${title} report`}
              onClick={(e) => {
                e.stopPropagation();
                if (onExportPDF || onExportExcel) {
                  setMenuOpen((prev) => !prev);
                } else if (onDownload) {
                  onDownload();
                }
              }}
            >
              <Download size={15} />
            </button>
          )}

          {menuOpen && (
            <div className={styles.exportMenu} onClick={(e) => e.stopPropagation()}>
              {onExportPDF && (
                <button
                  type="button"
                  className={styles.exportMenuItem}
                  onClick={() => {
                    setMenuOpen(false);
                    onExportPDF();
                  }}
                >
                  <FileText size={14} style={{ color: "#ef4444" }} />
                  <span>Export PDF</span>
                </button>
              )}
              {onExportExcel && (
                <button
                  type="button"
                  className={styles.exportMenuItem}
                  onClick={() => {
                    setMenuOpen(false);
                    onExportExcel();
                  }}
                >
                  <FileSpreadsheet size={14} style={{ color: "#16a34a" }} />
                  <span>Export Excel</span>
                </button>
              )}
            </div>
          )}

          {Icon && (
            <div className={`${styles.iconWrapper} ${styles[type]}`}>
              <Icon size={18} />
            </div>
          )}
        </div>
      </div>
      <div className={styles.cardBody}>
        <span className={styles.cardValue}>{value}</span>
        <p className={styles.cardSub}>{sub}</p>
      </div>
      {onClick && (
        <div className={styles.arrowIcon}>
          <ArrowUpRight size={14} />
        </div>
      )}
      <div className={styles.cardGlow} />
    </div>
  );
}

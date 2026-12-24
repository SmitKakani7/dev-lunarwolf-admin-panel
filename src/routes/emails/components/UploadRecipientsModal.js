"use client";
import React, { useState } from "react";
import styles from "../emails.module.scss";
import { X, UploadCloud, FileSpreadsheet, Download, CheckCircle2, AlertTriangle, Trash2 } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";

export default function UploadRecipientsModal({ isOpen, onClose, onApplyRecipients }) {
  const [file, setFile] = useState(null);
  const [parsedRecipients, setParsedRecipients] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  if (!isOpen) return null;

  const handleFile = async (uploadedFile) => {
    if (!uploadedFile) return;
    setFile(uploadedFile);
    setIsProcessing(true);

    try {
      const data = await uploadedFile.arrayBuffer();
      const workbook = XLSX.read(data, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

      if (!jsonData || jsonData.length === 0) {
        toast.error("The uploaded file contains no data.");
        setIsProcessing(false);
        return;
      }

      // Check header row or direct row data
      const firstRow = jsonData[0];
      let emailColIdx = -1;
      let nameColIdx = -1;
      let startIdx = 1;

      if (Array.isArray(firstRow)) {
        firstRow.forEach((cell, idx) => {
          const str = String(cell || "").toLowerCase().trim();
          if (str.includes("email") || str.includes("e-mail") || str.includes("mail")) {
            emailColIdx = idx;
          }
          if (str.includes("name") || str.includes("user") || str.includes("recipient")) {
            nameColIdx = idx;
          }
        });
      }

      // If no explicit header matched, assume column 0 is email and column 1 is name
      if (emailColIdx === -1) {
        emailColIdx = 0;
        nameColIdx = 1;
        startIdx = 0;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const validRecipients = [];
      const seenEmails = new Set();

      for (let i = startIdx; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) continue;

        const emailVal = String(row[emailColIdx] || "").trim();
        const nameVal = nameColIdx !== -1 && row[nameColIdx] ? String(row[nameColIdx]).trim() : "";

        if (emailVal && emailRegex.test(emailVal) && !seenEmails.has(emailVal.toLowerCase())) {
          seenEmails.add(emailVal.toLowerCase());
          validRecipients.push({
            email: emailVal.toLowerCase(),
            name: nameVal
          });
        }
      }

      if (validRecipients.length === 0) {
        toast.error("No valid email addresses found in the file.");
      } else {
        toast.success(`Successfully parsed ${validRecipients.length} recipients!`);
      }

      setParsedRecipients(validRecipients);
    } catch (err) {
      console.error("Error parsing file:", err);
      toast.error("Failed to parse recipient file. Please check format.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleDownloadSample = () => {
    const csvContent = "email,name\njohn.doe@example.com,John Doe\njane.smith@example.com,Jane Smith\nalex@lunarwolf.ai,Alex Rivera\n";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "recipients_sample_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Downloaded CSV sample template!");
  };

  const handleApply = () => {
    if (parsedRecipients.length === 0) {
      toast.error("No recipients to apply.");
      return;
    }
    onApplyRecipients(parsedRecipients);
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.uploadModalContainer} onClick={(e) => e.stopPropagation()}>
        <div className={styles.uploadModalHeader}>
          <div className={styles.headerLeft}>
            <h2>Upload Recipient List</h2>
            <p className={styles.subhead}>
              Upload a .csv, .xlsx, or .xls file containing your email recipients
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className={styles.uploadModalBody}>
          {/* Dropzone */}
          <div
            className={`${styles.dropzone} ${dragActive ? styles.dropzoneActive : ""}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <UploadCloud size={38} className={styles.uploadIcon} />
            <div className={styles.dropzoneText}>
              <span className={styles.highlight}>Click to upload</span> or drag and drop
            </div>
            <div className={styles.dropzoneHint}>CSV, XLSX, or XLS (email, name)</div>
            <input
              type="file"
              accept=".csv, .xlsx, .xls"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFile(e.target.files[0]);
                }
              }}
              className={styles.fileInput}
            />
          </div>

          {/* Sample Format bar */}
          <div className={styles.sampleBar}>
            <div className={styles.sampleInfo}>
              <FileSpreadsheet size={15} color="var(--primary)" />
              <span>Standard columns: <strong>email</strong> (required), <strong>name</strong> (optional)</span>
            </div>
            <button
              type="button"
              className={styles.downloadSampleBtn}
              onClick={handleDownloadSample}
            >
              <Download size={13} />
              <span>Download CSV Template</span>
            </button>
          </div>

          {/* Parsed summary & preview */}
          {parsedRecipients.length > 0 && (
            <div className={styles.parsedSummaryBox}>
              <div className={styles.summaryTop}>
                <div className={styles.countBadge}>
                  <CheckCircle2 size={16} color="var(--success)" />
                  <span><strong>{parsedRecipients.length}</strong> valid recipients found</span>
                </div>
                <button
                  type="button"
                  className={styles.clearParsedBtn}
                  onClick={() => {
                    setParsedRecipients([]);
                    setFile(null);
                  }}
                >
                  <Trash2 size={13} /> Clear
                </button>
              </div>

              <div className={styles.recipientsListScroll}>
                {parsedRecipients.slice(0, 10).map((r, idx) => (
                  <div key={idx} className={styles.recipientRowItem}>
                    <span className={styles.rowEmail}>{r.email}</span>
                    {r.name && <span className={styles.rowName}>({r.name})</span>}
                  </div>
                ))}
                {parsedRecipients.length > 10 && (
                  <div className={styles.moreRecipients}>
                    + {parsedRecipients.length - 10} more recipients
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className={styles.uploadModalFooter}>
          <button type="button" className={styles.outlineActionBtn} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={styles.primaryActionBtn}
            onClick={handleApply}
            disabled={parsedRecipients.length === 0 || isProcessing}
          >
            Apply {parsedRecipients.length > 0 ? `(${parsedRecipients.length}) Recipients` : "Recipients"}
          </button>
        </div>
      </div>
    </div>
  );
}

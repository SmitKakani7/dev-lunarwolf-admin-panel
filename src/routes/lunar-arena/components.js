"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, Inbox, Info, X } from "lucide-react";
import { arenaPath, entryLabels, tournamentLabel } from "./model";
import styles from "./arena.module.scss";

export function useClock(interval = 15000) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}

export function StatusBadge({ status, tournament, now }) {
  const label = tournament ? tournamentLabel(tournament, now) : entryLabels[status] || {
    PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected"
  }[status];
  const tone = {
    "Open for entry": "success", "Entries scheduled": "info", "Starting soon": "info",
    Live: "danger", "Calculating results": "warning", "Creating account": "info",
    Active: "success", Blocked: "danger", Pending: "warning", Approved: "success", Rejected: "danger"
  }[label] || "neutral";
  const isLive = label === "Live";
  return <span className={styles.badge} data-tone={tone} data-pulse={isLive ? "true" : undefined}><span aria-hidden="true" />{label}</span>;
}

export function BackLink({ href = arenaPath, children = "All tournaments" }) {
  return <Link className={styles.back} href={href}><ArrowLeft size={16} aria-hidden="true" />{children}</Link>;
}

export function PageHeading({ icon: Icon, title, subtitle, preview, children, actions }) {
  return (
    <header className={styles.heading}>
      <div className={styles.headingBody}>
        {Icon && <span className={styles.headingIcon}><Icon size={22} aria-hidden="true" /></span>}
        <div className={styles.headingText}>
          <div className={styles.headingTitleRow}>
            <h1>{title}</h1>
            {preview && (
              <span className={styles.previewBadge} title="Sample data is stored in this browser tab only.">
                <Info size={12} aria-hidden="true" /> Preview data
              </span>
            )}
          </div>
          {subtitle && <p className={styles.headingSubtitle}>{subtitle}</p>}
          {children && <div className={styles.headingDetail}>{children}</div>}
        </div>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}

export function Filters({ label, items, value, onChange, hideZeroCount = false }) {
  return (
    <div className={styles.filters} role="group" aria-label={label}>
      {items.map(item => {
        const isActive = value === item.value;
        const showCount = item.count !== undefined && (!hideZeroCount || isActive || item.count > 0);
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={isActive}
            data-dot={item.dot || undefined}
            onClick={() => onChange(item.value)}
          >
            {item.dot && <span className={styles.filterDot} aria-hidden="true" />}
            <span className={styles.filterText}>{item.label}</span>
            {showCount && <span className={styles.count}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({ title, action, children }) {
  return (
    <div className={styles.empty}>
      <Inbox size={26} aria-hidden="true" />
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}

export function DataTable({ columns, rows, rowKey = row => row.id, label, empty, emptyAction }) {
  if (!rows.length) return <EmptyState title={empty} action={emptyAction} />;
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table} aria-label={label} role="table">
        <thead role="rowgroup"><tr role="row">{columns.map(column => (
          <th
            role="columnheader"
            scope="col"
            key={column.key}
            data-align={column.align}
            className={column.nowrap ? styles.nowrap : undefined}
          >
            {column.label}
          </th>
        ))}</tr></thead>
        <tbody role="rowgroup">
          {rows.map(row => (
            <tr role="row" key={rowKey(row)}>
              {columns.map(column => (
                <td
                  role="cell"
                  key={column.key}
                  data-align={column.align}
                  className={column.nowrap ? styles.nowrap : undefined}
                >
                  <span className={styles.mobileLabel} aria-hidden="true">{column.label}</span>
                  <div>{column.render ? column.render(row) : row[column.key]}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ConfirmDialog({ title, description, children, onClose, onConfirm, confirmLabel, disabled, danger, returnFocus }) {
  return (
    <Dialog.Root open onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.dialog} onCloseAutoFocus={event => {
          event.preventDefault();
          (returnFocus?.isConnected ? returnFocus : document.querySelector("[data-arena-focus]"))?.focus();
        }}>
          <div className={styles.dialogHeading}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close type="button" className={styles.iconButton} aria-label="Close dialog"><X size={19} /></Dialog.Close>
          </div>
          <Dialog.Description className={styles.muted}>{description}</Dialog.Description>
          <form onSubmit={event => { event.preventDefault(); onConfirm?.(); }}>
            {children}
            <div className={styles.dialogActions}>
              <Dialog.Close type="button" className={styles.secondary}>{onConfirm ? "Back" : "Close"}</Dialog.Close>
              {onConfirm && <button type="submit" disabled={disabled} className={danger ? styles.danger : styles.primary}>{confirmLabel}</button>}
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function Field({ name, label, help, error, children, wide }) {
  return (
    <div className={wide ? styles.fieldWide : styles.field}>
      <label htmlFor={name}>{label}</label>
      {children}
      {help && <small id={name + "-help"}>{help}</small>}
      {error && <small className={styles.error} id={name + "-error"}>{error}</small>}
    </div>
  );
}

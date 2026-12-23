"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, Inbox, X } from "lucide-react";
import { arenaPath, entryLabels, tournamentLabel } from "./model";
import styles from "./arena.module.scss";

export function useClock(interval = 15000) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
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
  return <span className={styles.badge} data-tone={tone}><span aria-hidden="true" />{label}</span>;
}

export function BackLink({ href = arenaPath, children = "All tournaments" }) {
  return <Link className={styles.back} href={href}><ArrowLeft size={16} aria-hidden="true" />{children}</Link>;
}

export function PageHeading({ icon: Icon, title, children, actions }) {
  return (
    <header className={styles.heading}>
      <div className={styles.headingBody}>
        {Icon && <span className={styles.headingIcon}><Icon size={22} aria-hidden="true" /></span>}
        <div><h1>{title}</h1>{children && <div className={styles.headingDetail}>{children}</div>}</div>
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}

export function Filters({ label, items, value, onChange }) {
  return (
    <div className={styles.filters} role="group" aria-label={label}>
      {items.map(item => (
        <button key={item.value} type="button" aria-pressed={value === item.value} onClick={() => onChange(item.value)}>
          {item.label}
          {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return <div className={styles.empty}><Inbox size={24} aria-hidden="true" /><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}

export function DataTable({ columns, rows, rowKey = row => row.id, label, empty }) {
  if (!rows.length) return <EmptyState title={empty} />;
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table} aria-label={label} role="table">
        <thead role="rowgroup"><tr role="row">{columns.map(column => <th role="columnheader" scope="col" key={column.key}>{column.label}</th>)}</tr></thead>
        <tbody role="rowgroup">
          {rows.map(row => (
            <tr role="row" key={rowKey(row)}>
              {columns.map(column => (
                <td role="cell" key={column.key}>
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

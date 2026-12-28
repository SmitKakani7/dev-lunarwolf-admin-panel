"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, ArrowLeft, Clock, Inbox, Loader2, RefreshCw, WifiOff, X } from "lucide-react";
import PagePagination from "@/components/pagePagination";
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

/**
 * Counts down using a server clock offset (`server_time - browser_time`) so
 * device clock skew does not affect the timer. At zero, triggers `onReachedZero`
 * every 3s until status changes.
 */
export function ServerCountdown({ tournament, serverOffsetMs = 0, onReachedZero }) {
  const status = tournament?.status;
  const isLive = status === "LIVE";
  const isOpen = status === "OPEN";
  const targetIso = isLive ? tournament?.end_at : isOpen ? tournament?.start_at : null;
  const targetMs = targetIso ? Date.parse(targetIso) : NaN;
  const [serverNow, setServerNow] = useState(null);
  const reachedRef = useRef(false);
  const onReachedRef = useRef(onReachedZero);

  useEffect(() => {
    onReachedRef.current = onReachedZero;
  }, [onReachedZero]);

  useEffect(() => {
    reachedRef.current = false;
  }, [targetIso, status]);

  useEffect(() => {
    if ((!isLive && !isOpen) || !Number.isFinite(targetMs)) {
      setServerNow(null);
      return undefined;
    }

    const tick = () => setServerNow(Date.now() + serverOffsetMs);
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [isLive, isOpen, targetMs, serverOffsetMs]);

  const remainingMs = serverNow !== null && Number.isFinite(targetMs) ? targetMs - serverNow : null;
  const atZero = remainingMs !== null && remainingMs <= 0;

  useEffect(() => {
    if (!atZero || !onReachedRef.current) return undefined;
    if (!reachedRef.current) {
      reachedRef.current = true;
      onReachedRef.current();
    }
    const retry = setInterval(() => {
      onReachedRef.current?.();
    }, 3000);
    return () => clearInterval(retry);
  }, [atZero]);

  if ((!isLive && !isOpen) || remainingMs === null) return null;

  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");

  return (
    <>
      <span className={styles.countdownPill} aria-live="off">
        <Clock size={13} aria-hidden="true" />
        {atZero
          ? isLive
            ? "Finishing…"
            : "Starting…"
          : `${isLive ? "Ends in " : "Starts in "}${days}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`}
      </span>
      {tournament?.market_open === false && (
        <span className={styles.marketClosedPill}>Market closed</span>
      )}
    </>
  );
}

export function StatusBadge({ status, tournament, now }) {
  const label = tournament
    ? tournamentLabel(tournament, now)
    : entryLabels[status] ||
      {
        PENDING: "Pending",
        APPROVED: "Approved",
        REJECTED: "Rejected",
      }[status] ||
      String(status || "—");
  const tone =
    {
      "Open for entry": "success",
      "Entries scheduled": "info",
      "Starting soon": "info",
      "Registration paused": "warning",
      Live: "danger",
      "Calculating results": "warning",
      "Creating account": "info",
      "Closing trades": "warning",
      Active: "success",
      Blocked: "danger",
      Failed: "danger",
      Pending: "warning",
      Approved: "success",
      Rejected: "danger",
    }[label] || "neutral";
  const isLive = label === "Live";
  return (
    <span className={styles.badge} data-tone={tone} data-pulse={isLive ? "true" : undefined}>
      <span aria-hidden="true" />
      {label}
    </span>
  );
}

export function ReconnectingPill({ visible }) {
  if (!visible) return null;
  return (
    <span className={styles.reconnecting} role="status" aria-live="polite">
      <WifiOff size={13} aria-hidden="true" /> Reconnecting…
    </span>
  );
}

export function BackLink({ href = arenaPath, children = "All tournaments" }) {
  return (
    <Link className={styles.back} href={href}>
      <ArrowLeft size={16} aria-hidden="true" />
      {children}
    </Link>
  );
}

export function PageHeading({ icon: Icon, title, subtitle, children, actions }) {
  return (
    <header className={styles.heading}>
      <div className={styles.headingBody}>
        {Icon && (
          <span className={styles.headingIcon}>
            <Icon size={22} aria-hidden="true" />
          </span>
        )}
        <div className={styles.headingText}>
          <div className={styles.headingTitleRow}>
            <h1>{title}</h1>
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
      {items.map((item) => {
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

export function ErrorState({ title = "We couldn't load this page.", message, onRetry }) {
  return (
    <div className={styles.empty} role="alert">
      <AlertCircle size={28} className={styles.loss} aria-hidden="true" />
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {onRetry && (
        <div className={styles.emptyAction}>
          <button type="button" className={styles.secondary} onClick={onRetry}>
            <RefreshCw size={15} aria-hidden="true" /> Try again
          </button>
        </div>
      )}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className={styles.skeletonCard} style={{ border: 0, boxShadow: "none" }} role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

export function PaginationBar({ page, limit, total, onPageChange, onLimitChange, disabled }) {
  const totalPages = Math.max(1, Math.ceil((total || 0) / (limit || 20)));
  if (!total || total <= limit) return null;
  return (
    <div className={styles.paginationWrap}>
      <PagePagination
        currentPage={page}
        totalPages={totalPages}
        itemsPerPage={limit}
        totalItems={total}
        onPageChange={onPageChange}
        onItemsPerPageChange={onLimitChange}
        disabled={disabled}
      />
    </div>
  );
}

export function DataTable({
  columns,
  rows,
  rowKey = (row) => row.id,
  rowClassName,
  label,
  empty,
  emptyAction,
}) {
  if (!rows.length) return <EmptyState title={empty} action={emptyAction} />;
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table} aria-label={label} role="table">
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => (
              <th
                role="columnheader"
                scope="col"
                key={column.key}
                data-align={column.align}
                className={[column.nowrap ? styles.nowrap : "", column.className || ""].filter(Boolean).join(" ") || undefined}
              >
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map((row, index) => (
            <tr
              role="row"
              key={rowKey(row, index)}
              className={rowClassName ? rowClassName(row, index) : undefined}
            >
              {columns.map((column) => (
                <td
                  role="cell"
                  key={column.key}
                  data-align={column.align}
                  className={[column.nowrap ? styles.nowrap : "", column.className || ""].filter(Boolean).join(" ") || undefined}
                >
                  <span className={styles.mobileLabel} aria-hidden="true">
                    {column.label}
                  </span>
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

export function ConfirmDialog({
  title,
  description,
  children,
  onClose,
  onConfirm,
  confirmLabel,
  disabled,
  submitting = false,
  error = null,
  danger,
  wide = false,
  returnFocus,
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !submitting) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={wide ? `${styles.dialog} ${styles.dialogWide}` : styles.dialog}
          onEscapeKeyDown={(event) => {
            if (submitting) event.preventDefault();
          }}
          onPointerDownOutside={(event) => {
            if (submitting) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            (returnFocus?.isConnected ? returnFocus : document.querySelector("[data-arena-focus]"))?.focus();
          }}
        >
          <div className={styles.dialogHeading}>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close
              type="button"
              className={styles.iconButton}
              aria-label="Close dialog"
              disabled={submitting}
            >
              <X size={19} />
            </Dialog.Close>
          </div>
          <Dialog.Description className={styles.muted}>{description}</Dialog.Description>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (submitting || disabled) return;
              onConfirm?.();
            }}
          >
            {children}
            {error && (
              <div className={styles.dialogError} role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
            <div className={styles.dialogActions}>
              <Dialog.Close type="button" className={styles.secondary} disabled={submitting}>
                {onConfirm ? "Back" : "Close"}
              </Dialog.Close>
              {onConfirm && (
                <button
                  type="submit"
                  disabled={disabled || submitting}
                  className={danger ? styles.danger : styles.primary}
                >
                  {submitting && <Loader2 size={15} className={styles.spinner} aria-hidden="true" />}
                  {confirmLabel}
                </button>
              )}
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
      {help && <small id={`${name}-help`}>{help}</small>}
      {error && (
        <small className={styles.error} id={`${name}-error`}>
          {error}
        </small>
      )}
    </div>
  );
}

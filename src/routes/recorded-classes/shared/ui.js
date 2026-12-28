"use client";
import React from "react";
import Link from "next/link";
import classNames from "classnames";
import { AlertIcon } from "./icons";
import styles from "../styles/shared.module.scss";

/** Button, or a link when `href` is given. */
export function ActionButton({
  variant = "primary",
  size,
  href,
  isLoading = false,
  disabled,
  className,
  children,
  ...props
}) {
  const classes = classNames(styles.button, styles[variant], size && styles[size], className);
  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={classes}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...props}
    >
      {isLoading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Badge({ tone = "neutral", children }) {
  return <span className={classNames(styles.badge, styles[`tone_${tone}`])}>{children}</span>;
}

const STATUS_TONES = {
  published: "success",
  active: "success",
  draft: "neutral",
  archived: "warning",
  expired: "warning",
  revoked: "danger",
};
export const getStatusTone = (status) => STATUS_TONES[status] || "neutral";

export function ProgressBar({ value, label, isThin = false }) {
  const percent = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div
      className={classNames(styles.progress, isThin && styles.progressThin)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
    >
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

export function Skeleton({ width = "100%", height = 14, radius = 6, className }) {
  return (
    <span
      className={classNames(styles.skeleton, className)}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

/** Wraps skeletons so screen readers hear one "Loading" message. */
export function LoadingRegion({ className, children }) {
  return (
    <div className={className} role="status" aria-busy="true">
      <span className={styles.srOnly}>Loading…</span>
      {children}
    </div>
  );
}

export function TableSkeleton({ rows = 6 }) {
  return (
    <LoadingRegion className={styles.tableSkeleton}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} height={44} radius={10} />
      ))}
    </LoadingRegion>
  );
}

export function PageSkeleton() {
  return (
    <div className={styles.pageSkeleton}>
      <TableSkeleton />
    </div>
  );
}

/** Empty, error and not-found message with optional actions. */
export function StateMessage({ tone = "neutral", icon, title, text, children }) {
  return (
    <div
      className={classNames(styles.state, tone === "danger" && styles.stateDanger)}
      role={tone === "danger" ? "alert" : undefined}
    >
      <span className={styles.stateIcon}>{icon || <AlertIcon size={24} />}</span>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {children && <div className={styles.stateActions}>{children}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <StateMessage tone="danger" title="This could not be loaded" text={error?.message}>
      {onRetry && (
        <ActionButton variant="secondary" onClick={() => onRetry()}>
          Try again
        </ActionButton>
      )}
    </StateMessage>
  );
}

export function PageHeader({ title, subtitle, back, children }) {
  return (
    <header className={styles.pageHeader}>
      <div>
        {back}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className={styles.pageActions}>{children}</div>}
    </header>
  );
}

/** Trail of links back up the page hierarchy; the last item is the current page. */
export function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
      <ol>
        {items.map(({ label, href }, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={index}>
              {href && !isLast ? <Link href={href}>{label}</Link> : <span aria-current={isLast ? "page" : undefined}>{label}</span>}
              {!isLast && <span className={styles.breadcrumbSeparator} aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

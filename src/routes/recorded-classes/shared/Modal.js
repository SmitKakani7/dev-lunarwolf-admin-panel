"use client";
import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import classNames from "classnames";
import { CloseIcon } from "./icons";
import styles from "../styles/shared.module.scss";

const FOCUSABLE =
  "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), video[controls]";

/**
 * Dialog or side drawer. `isLocked` blocks closing while something is running.
 */
export default function Modal({
  title,
  onClose,
  isLocked = false,
  isDrawer = false,
  isWide = false,
  footer,
  children,
}) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  closeRef.current = isLocked ? null : onClose;

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    const onKeyDown = (event) => {
      const panel = panelRef.current;
      // Leave keys alone when another dialog (such as a confirmation) is on top.
      if (!panel || (document.activeElement !== document.body && !panel.contains(document.activeElement)))
        return;
      if (event.key === "Escape") closeRef.current?.();
      if (event.key !== "Tab") return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  return createPortal(
    <div
      className={classNames(styles.overlay, isDrawer && styles.overlayDrawer)}
      data-lenis-prevent="true"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeRef.current?.();
      }}
    >
      <div
        ref={panelRef}
        className={classNames(styles.modal, isDrawer && styles.drawer, isWide && styles.modalWide)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className={styles.modalHeader}>
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            disabled={isLocked}
            aria-label="Close"
          >
            <CloseIcon />
          </button>
        </div>
        <div className={styles.modalBody}>{children}</div>
        {footer && <div className={styles.modalFooter}>{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

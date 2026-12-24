import React from "react";
import styles from "../users.module.scss";

export default function StatusBadge({ active }) {
  return (
    <span className={`${styles.statusBadge} ${active ? styles.active : styles.inactive}`}>
      <svg width="7" height="7" viewBox="0 0 8 8" fill="currentColor" style={{ flexShrink: 0, display: "inline-block" }}>
        <circle cx="4" cy="4" r="3.5" />
      </svg>
      {active ? "Active" : "Inactive"}
    </span>
  );
}

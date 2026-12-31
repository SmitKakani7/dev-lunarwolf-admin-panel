import React from "react";
import styles from "../systemUsers.module.scss";

export default function StatusBadge({ active }) {
  return (
    <span className={`${styles.statusBadge} ${active ? styles.active : styles.inactive}`}>
      <span className={styles.dot} />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

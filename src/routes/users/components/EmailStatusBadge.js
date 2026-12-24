import React from "react";
import styles from "../users.module.scss";

export default function EmailStatusBadge({ verified, onVerify }) {
  const circleDot = (
    <svg width="7" height="7" viewBox="0 0 8 8" fill="currentColor" style={{ flexShrink: 0, display: "inline-block" }}>
      <circle cx="4" cy="4" r="3.5" />
    </svg>
  );

  if (verified) {
    return (
      <span className={`${styles.emailStatusBadge} ${styles.verified}`}>
        {circleDot}
        Verified
      </span>
    );
  }

  return (
    <button
      type="button"
      className={`${styles.emailStatusBadge} ${styles.unverified}`}
      onClick={(e) => {
        e.stopPropagation();
        if (onVerify) onVerify();
      }}
      title="Click to verify email"
    >
      {circleDot}
      Unverified
    </button>
  );
}

import React from "react";
import styles from "../users.module.scss";

export default function PhoneStatusBadge({ verified, onVerify }) {
  const circleDot = (
    <svg width="7" height="7" viewBox="0 0 8 8" fill="currentColor" style={{ flexShrink: 0, display: "inline-block" }}>
      <circle cx="4" cy="4" r="3.5" />
    </svg>
  );

  if (verified) {
    return (
      <span className={`${styles.phoneStatusBadge} ${styles.phoneVerified}`}>
        {circleDot}
        Verified
      </span>
    );
  }

  return (
    <button
      type="button"
      className={`${styles.phoneStatusBadge} ${styles.phoneUnverified}`}
      onClick={(e) => {
        e.stopPropagation();
        if (onVerify) onVerify();
      }}
      title="Click to verify mobile number"
    >
      {circleDot}
      Unverified
    </button>
  );
}

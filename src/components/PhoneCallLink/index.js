"use client";

import React from "react";

export default function PhoneCallLink({ phoneNumber, mask = false }) {
  if (!phoneNumber || phoneNumber === "—") {
    return <span>—</span>;
  }

  // Sanitize phone number for tel link (remove all non-digit and non-plus characters)
  const sanitizedNumber = phoneNumber.replace(/[^\d+]/g, "");

  // Mask: replace all characters except last 4 with asterisks
  const displayNumber = mask && phoneNumber.length > 4
    ? phoneNumber.slice(0, -4).replace(/./g, '*') + phoneNumber.slice(-4)
    : phoneNumber;

  return (
    <a
      href={mask ? undefined : `tel:${sanitizedNumber}`}
      {...(mask ? { role: "button", tabIndex: 0 } : {})}
      style={{
        color: "inherit",
        textDecoration: "none",
        cursor: "pointer",
        whiteSpace: "nowrap",
      }}
      onClick={(e) => {
        e.stopPropagation(); // Avoid triggering any row click events
      }}
    >
      {displayNumber}
    </a>
  );
}

"use client";

import React from "react";

export default function PhoneCallLink({ phoneNumber }) {
  if (!phoneNumber || phoneNumber === "—") {
    return <span>—</span>;
  }

  // Sanitize phone number for tel link (remove all non-digit and non-plus characters)
  const sanitizedNumber = phoneNumber.replace(/[^\d+]/g, "");

  return (
    <a
      href={`tel:${sanitizedNumber}`}
      style={{
        color: "inherit",
        textDecoration: "none",
        cursor: "pointer"
      }}
      onClick={(e) => {
        e.stopPropagation(); // Avoid triggering any row click events
      }}
    >
      {phoneNumber}
    </a>
  );
}

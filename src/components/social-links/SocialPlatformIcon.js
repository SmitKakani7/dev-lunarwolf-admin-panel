"use client";

import React from "react";
import { Globe, Mail, Phone, MapPin, Linkedin, Github } from "lucide-react";

export function SocialPlatformIcon({ platform, size = 18, className = "" }) {
  const p = String(platform || "").toLowerCase().trim();

  switch (p) {
    case "email":
    case "mail":
    case "contact_email":
      return <Mail size={size} className={className} />;

    case "phone":
    case "tel":
    case "contact_phone":
    case "mobile":
      return <Phone size={size} className={className} />;

    case "address":
    case "location":
    case "contact_address":
    case "office_address":
      return <MapPin size={size} className={className} />;

    case "whatsapp":
    case "contact_whatsapp":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
        >
          <path d="M12.004 2C6.48 2 2 6.48 2 12c0 1.94.557 3.753 1.524 5.286L2.05 22l4.898-1.433A9.957 9.957 0 0 0 12.004 22c5.523 0 10-4.48 10-10s-4.477-10-10-10zm5.834 14.184c-.244.686-1.22 1.32-1.83 1.41-.57.085-1.314.122-3.818-.914-3.197-1.323-5.253-4.57-5.412-4.783-.16-.213-1.293-1.722-1.293-3.284 0-1.562.817-2.33 1.107-2.648.29-.318.633-.398.844-.398.21 0 .422.002.608.01.196.01.458-.075.717.547.268.643.914 2.228.995 2.39.08.162.133.35.027.563-.107.213-.16.347-.32.536-.16.19-.336.423-.48.568-.16.16-.328.334-.141.654.187.32.83 1.368 1.782 2.215 1.223 1.09 2.254 1.428 2.574 1.588.32.16.507.133.694-.08.187-.213.801-.933 1.015-1.253.213-.32.427-.267.72-.16.293.107 1.867.88 2.187 1.04.32.16.533.24.613.373.08.133.08.773-.164 1.459z" />
        </svg>
      );

    case "x":
    case "twitter":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );

    case "youtube":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
        >
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );

    case "discord":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
        >
          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
        </svg>
      );

    case "telegram":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
        >
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
        </svg>
      );

    case "instagram":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );

    case "facebook":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
        >
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );

    case "linkedin":
      return <Linkedin size={size} className={className} />;

    case "github":
      return <Github size={size} className={className} />;

    default:
      return <Globe size={size} className={className} />;
  }
}

export function getPlatformBadgeStyle(platform) {
  const p = String(platform || "").toLowerCase().trim();
  switch (p) {
    case "email":
    case "mail":
    case "contact_email":
      return {
        bg: "rgba(56, 189, 248, 0.14)",
        color: "#38bdf8",
        border: "rgba(56, 189, 248, 0.35)",
        glow: "rgba(56, 189, 248, 0.25)",
      };
    case "phone":
    case "tel":
    case "contact_phone":
      return {
        bg: "rgba(34, 197, 94, 0.14)",
        color: "#22c55e",
        border: "rgba(34, 197, 94, 0.35)",
        glow: "rgba(34, 197, 94, 0.25)",
      };
    case "address":
    case "location":
    case "contact_address":
    case "office_address":
      return {
        bg: "rgba(245, 158, 11, 0.14)",
        color: "#f59e0b",
        border: "rgba(245, 158, 11, 0.35)",
        glow: "rgba(245, 158, 11, 0.25)",
      };
    case "whatsapp":
    case "contact_whatsapp":
      return {
        bg: "rgba(37, 211, 102, 0.14)",
        color: "#25D366",
        border: "rgba(37, 211, 102, 0.35)",
        glow: "rgba(37, 211, 102, 0.25)",
      };
    case "x":
    case "twitter":
      return {
        bg: "rgba(255, 255, 255, 0.08)",
        color: "#ffffff",
        border: "rgba(255, 255, 255, 0.2)",
        glow: "rgba(255, 255, 255, 0.15)",
      };
    case "youtube":
      return {
        bg: "rgba(255, 0, 0, 0.12)",
        color: "#ff4d4d",
        border: "rgba(255, 0, 0, 0.3)",
        glow: "rgba(255, 0, 0, 0.25)",
      };
    case "discord":
      return {
        bg: "rgba(88, 101, 242, 0.14)",
        color: "#7983f5",
        border: "rgba(88, 101, 242, 0.35)",
        glow: "rgba(88, 101, 242, 0.3)",
      };
    case "telegram":
      return {
        bg: "rgba(34, 158, 217, 0.14)",
        color: "#38bdf8",
        border: "rgba(34, 158, 217, 0.35)",
        glow: "rgba(34, 158, 217, 0.25)",
      };
    case "instagram":
      return {
        bg: "rgba(225, 48, 108, 0.14)",
        color: "#f472b6",
        border: "rgba(225, 48, 108, 0.35)",
        glow: "rgba(225, 48, 108, 0.25)",
      };
    case "facebook":
      return {
        bg: "rgba(24, 119, 242, 0.14)",
        color: "#60a5fa",
        border: "rgba(24, 119, 242, 0.35)",
        glow: "rgba(24, 119, 242, 0.25)",
      };
    case "linkedin":
      return {
        bg: "rgba(10, 102, 194, 0.14)",
        color: "#0a66c2",
        border: "rgba(10, 102, 194, 0.35)",
        glow: "rgba(10, 102, 194, 0.25)",
      };
    case "github":
      return {
        bg: "rgba(168, 85, 247, 0.14)",
        color: "#a855f7",
        border: "rgba(168, 85, 247, 0.35)",
        glow: "rgba(168, 85, 247, 0.25)",
      };
    default:
      return {
        bg: "var(--primary-light)",
        color: "var(--primary-hover)",
        border: "rgba(var(--primary-rgb), 0.3)",
        glow: "rgba(var(--primary-rgb), 0.2)",
      };
  }
}


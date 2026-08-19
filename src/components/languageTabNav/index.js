"use client";
import React from "react";
import styles from "./languageTabNav.module.scss";

export const DEFAULT_LANG_TABS = [
  {
    code: "en",
    label: "English",
    flagSvg: (
      <svg width="20" height="15" viewBox="0 0 60 30" style={{ borderRadius: "2px", flexShrink: 0 }}>
        <clipPath id="uk-flag-nav"><rect width="60" height="30" rx="2" /></clipPath>
        <g clipPath="url(#uk-flag-nav)">
          <rect width="60" height="30" fill="#012169"/>
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2"/>
          <path d="M30,0 V30 M0,15 H60" stroke="#fff" strokeWidth="10"/>
          <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6"/>
        </g>
      </svg>
    ),
  },
  {
    code: "ar",
    label: "Arabic (العربية)",
    flagSvg: (
      <svg width="20" height="15" viewBox="0 0 60 40" style={{ borderRadius: "2px", flexShrink: 0 }}>
        <rect width="60" height="40" rx="2" fill="#006C35"/>
        <path d="M12 25 h36 M20 18 h20" stroke="#ffffff" strokeWidth="3" strokeLinecap="round"/>
      </svg>
    ),
    isRtl: true,
  },
  {
    code: "ph",
    label: "Filipino (Tagalog)",
    flagSvg: (
      <svg width="20" height="15" viewBox="0 0 60 40" style={{ borderRadius: "2px", flexShrink: 0 }}>
        <rect width="60" height="20" y="0" fill="#0038A8"/>
        <rect width="60" height="20" y="20" fill="#CE1126"/>
        <polygon points="0,0 26,20 0,40" fill="#FFFFFF"/>
        <circle cx="9" cy="20" r="3.5" fill="#FCD116"/>
      </svg>
    ),
  },
];

export default function LanguageTabNav({
  activeTab = "en",
  onChangeTab,
  tabs = DEFAULT_LANG_TABS,
  className = "",
}) {
  return (
    <div className={`${styles.langSubNav} ${className}`.trim()}>
      {tabs.map((tab) => (
        <button
          key={tab.code}
          type="button"
          className={`${styles.langPill} ${activeTab === tab.code ? styles.activeLang : ""}`}
          onClick={() => onChangeTab && onChangeTab(tab.code)}
        >
          {tab.flagSvg}
          <span>{tab.label}</span>
        </button>
      ))}
    </div>
  );
}

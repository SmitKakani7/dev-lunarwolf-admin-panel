"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import * as Flags from "country-flag-icons/react/3x2";
import { ChevronDown, Search, X } from "lucide-react";
import { POPULAR_COUNTRIES } from "@/constants/countryCodes";
import styles from "./countrySelect.module.scss";

/**
 * Custom Country Select Dropdown with real SVG Country Flags.
 * Displays the popular countries (India +91, Pakistan +92, etc.) matching system user registrations.
 * Passes dial codes (e.g. +91, +93) to API filters as country_code.
 */
export default function CountrySelect({
  value,
  onChange,
  placeholder = "All Countries",
  className = "",
  style = {},
  align = "auto", // "auto" | "right" | "left"
  valueType = "dialCode", // "dialCode" (default: +91, +93) | "code" (ISO: IN, US) | "name" (India)
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [openRightAligned, setOpenRightAligned] = useState(false);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const countries = useMemo(() => POPULAR_COUNTRIES, []);

  const selectedCountry = useMemo(() => {
    if (!value) return null;
    const v = String(value).trim().toLowerCase();
    const vNoPlus = v.replace(/^\+/, "");
    return (
      countries.find(
        (c) =>
          c.dialCode.toLowerCase() === v ||
          c.dialCode.replace(/^\+/, "").toLowerCase() === vNoPlus ||
          c.code.toLowerCase() === v ||
          c.name.toLowerCase() === v ||
          (v === "united states" && c.name.toLowerCase().includes("united states"))
      ) || null
    );
  }, [value, countries]);

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return countries;
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dialCode.toLowerCase().includes(q) ||
        c.label.toLowerCase().includes(q) ||
        (qDigits && c.dialCode.replace(/\D/g, "").includes(qDigits))
    );
  }, [countries, search]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      if (align === "right") {
        setOpenRightAligned(true);
      } else if (align === "left") {
        setOpenRightAligned(false);
      } else if (dropdownRef.current) {
        const rect = dropdownRef.current.getBoundingClientRect();
        const spaceOnRight = window.innerWidth - rect.left;
        if (spaceOnRight < 280 || rect.right > window.innerWidth - 100) {
          setOpenRightAligned(true);
        } else {
          setOpenRightAligned(false);
        }
      }

      if (searchInputRef.current) {
        searchInputRef.current.focus();
      }
    } else {
      setSearch("");
    }
  }, [isOpen, align]);

  const handleSelect = (countryItem) => {
    if (!countryItem) {
      onChange("", null);
    } else {
      let val = countryItem.dialCode || countryItem.code;
      if (valueType === "name") {
        val = countryItem.name === "United States / Canada" ? "United States" : countryItem.name;
      } else if (valueType === "code") {
        val = countryItem.code;
      }
      onChange(val, countryItem);
    }
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange("", null);
    setIsOpen(false);
  };

  const renderFlag = (code) => {
    if (!code) return null;
    const FlagComponent = Flags[code.toUpperCase()];
    if (!FlagComponent) return null;
    return (
      <span className={styles.flagIconWrapper}>
        <FlagComponent className={styles.flagSvg} />
      </span>
    );
  };

  return (
    <div
      className={`${styles.container} ${className}`}
      style={style}
      ref={dropdownRef}
    >
      <div
        className={`${styles.trigger} ${isOpen ? styles.triggerActive : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <div className={styles.selectedContent}>
          {selectedCountry ? (
            <>
              {renderFlag(selectedCountry.code)}
              <span className={styles.countryName}>
                {selectedCountry.label || `${selectedCountry.name} (${selectedCountry.dialCode})`}
              </span>
            </>
          ) : (
            <span className={styles.placeholder}>{placeholder}</span>
          )}
        </div>

        <div className={styles.triggerIcons}>
          {selectedCountry && (
            <button
              type="button"
              className={styles.clearBtn}
              onClick={handleClear}
              title="Clear selection"
            >
              <X size={14} />
            </button>
          )}
          <ChevronDown
            size={16}
            className={`${styles.chevron} ${isOpen ? styles.chevronRotated : ""}`}
          />
        </div>
      </div>

      {isOpen && (
        <div
          className={`${styles.menu} ${openRightAligned ? styles.menuAlignRight : styles.menuAlignLeft}`}
        >
          <div className={styles.searchWrapper}>
            <Search size={14} className={styles.searchIcon} />
            <input
              ref={searchInputRef}
              type="text"
              className={styles.searchInput}
              placeholder="Search country or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className={styles.optionsList}>
            <div
              className={`${styles.option} ${!value ? styles.optionSelected : ""}`}
              onClick={() => handleSelect(null)}
            >
              <span className={styles.optionPlaceholder}>{placeholder}</span>
            </div>

            {filteredCountries.length === 0 ? (
              <div className={styles.noResults}>No country found</div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected =
                  selectedCountry &&
                  (selectedCountry.code === c.code ||
                    selectedCountry.dialCode === c.dialCode);
                return (
                  <div
                    key={`${c.code}-${c.dialCode}`}
                    className={`${styles.option} ${isSelected ? styles.optionSelected : ""}`}
                    onClick={() => handleSelect(c)}
                  >
                    {renderFlag(c.code)}
                    <span className={styles.optionName}>{c.label || c.name}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

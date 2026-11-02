"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Country } from "country-state-city";
import * as Flags from "country-flag-icons/react/3x2";
import { ChevronDown, Search, X } from "lucide-react";
import styles from "./countrySelect.module.scss";

/**
 * Custom Country Select Dropdown with real SVG Country Flags.
 * Handles Windows OS emoji limitation by rendering crisp SVG flags.
 * Supports auto right/left alignment to never clip out of screen viewport.
 */
export default function CountrySelect({
  value,
  onChange,
  placeholder = "All Countries",
  className = "",
  style = {},
  align = "auto", // "auto" | "right" | "left"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [openRightAligned, setOpenRightAligned] = useState(false);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  const countries = useMemo(() => {
    try {
      return Country.getAllCountries().map((c) => ({
        code: c.isoCode,
        name: c.name,
      }));
    } catch (e) {
      return [];
    }
  }, []);

  const selectedCountry = useMemo(() => {
    if (!value) return null;
    return (
      countries.find(
        (c) =>
          c.name.toLowerCase() === value.toLowerCase() ||
          c.code.toLowerCase() === value.toLowerCase()
      ) || null
    );
  }, [value, countries]);

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return countries;
    const q = search.trim().toLowerCase();
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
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
      // Check position to avoid right screen clipping
      if (align === "right") {
        setOpenRightAligned(true);
      } else if (align === "left") {
        setOpenRightAligned(false);
      } else if (dropdownRef.current) {
        const rect = dropdownRef.current.getBoundingClientRect();
        const spaceOnRight = window.innerWidth - rect.left;
        // If not enough space to the right (at least 260px) or trigger is on right half of screen
        if (spaceOnRight < 260 || rect.right > window.innerWidth - 100) {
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

  const handleSelect = (countryName) => {
    onChange(countryName);
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    onChange("");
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
              <span className={styles.countryName}>{selectedCountry.name}</span>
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
              placeholder="Search country..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className={styles.optionsList}>
            <div
              className={`${styles.option} ${!value ? styles.optionSelected : ""}`}
              onClick={() => handleSelect("")}
            >
              <span className={styles.optionPlaceholder}>{placeholder}</span>
            </div>

            {filteredCountries.length === 0 ? (
              <div className={styles.noResults}>No country found</div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected =
                  selectedCountry && selectedCountry.code === c.code;
                return (
                  <div
                    key={c.code}
                    className={`${styles.option} ${isSelected ? styles.optionSelected : ""}`}
                    onClick={() => handleSelect(c.name)}
                  >
                    {renderFlag(c.code)}
                    <span className={styles.optionName}>{c.name}</span>
                    <span className={styles.optionCode}>{c.code}</span>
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

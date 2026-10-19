import React, { useState, useEffect, useRef } from "react";
import styles from "./pagePagination.module.scss";

export function PageInput({
  page = 1,
  totalPages = 1,
  onPageChange,
  size = "md",
  disabled = false,
  className = "",
}) {
  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const validCurrentPage = Math.max(1, Math.min(Number(page) || 1, safeTotalPages));
  const [inputVal, setInputVal] = useState(String(validCurrentPage));
  const [isInvalid, setIsInvalid] = useState(false);
  const errorTimerRef = useRef(null);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    };
  }, []);

  // Sync state whenever the page prop changes externally
  useEffect(() => {
    setInputVal(String(validCurrentPage));
  }, [validCurrentPage]);

  const commitPage = (val, triggerError = true) => {
    if (disabled) return;
    if (val === "" || Number(val) === validCurrentPage) {
      setInputVal(String(validCurrentPage));
      return;
    }

    const pageNum = parseInt(val, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= safeTotalPages) {
      if (onPageChange) {
        onPageChange(pageNum);
      }
    } else {
      if (triggerError) {
        setIsInvalid(true);
        if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
        errorTimerRef.current = setTimeout(() => {
          setIsInvalid(false);
          setInputVal(String(validCurrentPage));
        }, 500);
      } else {
        setInputVal(String(validCurrentPage));
      }
    }
  };

  const handleChange = (e) => {
    if (disabled) return;
    const val = e.target.value.replace(/[^0-9]/g, "");
    setInputVal(val);
    if (isInvalid) setIsInvalid(false);
  };

  const handleKeyDown = (e) => {
    if (disabled) return;
    if (e.key === "Enter") {
      e.preventDefault();
      commitPage(inputVal, true);
      e.target.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setInputVal(String(validCurrentPage));
      e.target.blur();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (validCurrentPage < safeTotalPages && onPageChange) {
        onPageChange(validCurrentPage + 1);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (validCurrentPage > 1 && onPageChange) {
        onPageChange(validCurrentPage - 1);
      }
    }
  };

  const handleBlur = () => {
    commitPage(inputVal, false);
  };

  // Debounced auto-jump when a valid page number is typed
  useEffect(() => {
    if (disabled || !inputVal || Number(inputVal) === validCurrentPage) return;
    const pageNum = parseInt(inputVal, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= safeTotalPages) {
      const timer = setTimeout(() => {
        if (onPageChange) {
          onPageChange(pageNum);
        }
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [inputVal, validCurrentPage, safeTotalPages, onPageChange, disabled]);

  const charCount = Math.max(String(inputVal).length, 1);
  const calculatedWidth = size === "sm"
    ? Math.max(34, charCount * 8 + 14)
    : Math.max(38, charCount * 9 + 18);

  const inputClasses = [
    size === "sm" ? styles.pageInputSm : styles.size,
    isInvalid ? styles.invalid : "",
    disabled ? styles.disabled : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      disabled={disabled}
      className={inputClasses}
      style={{ width: `${calculatedWidth}px` }}
      value={inputVal}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      onFocus={(e) => e.target.select()}
      title={`Page ${validCurrentPage} of ${safeTotalPages} — Type page number and press Enter to jump`}
      aria-label={`Current page ${validCurrentPage} of ${safeTotalPages}`}
    />
  );
}

export default PageInput;

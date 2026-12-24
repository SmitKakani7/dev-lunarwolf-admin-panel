import React from "react";
import styles from "./pagePagination.module.scss";
import { PageInput } from "./PageInput";

export { PageInput };

export default function PagePagination({
  currentPage = 1,
  totalPages = 1,
  itemsPerPage = 10,
  totalItems = 0,
  onPageChange,
  disabled = false,
  itemsPerPageOptions = [10, 20, 50, 100],
  onItemsPerPageChange,
}) {
  if (!totalPages || totalPages <= 0) return null;

  const validCurrentPage = Math.max(1, Math.min(Number(currentPage) || 1, totalPages));
  const startItem = totalItems === 0 ? 0 : (validCurrentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(validCurrentPage * itemsPerPage, totalItems || 0);

  const handlePrev = () => {
    if (validCurrentPage > 1 && onPageChange && !disabled) {
      onPageChange(validCurrentPage - 1);
    }
  };

  const handleNext = () => {
    if (validCurrentPage < totalPages && onPageChange && !disabled) {
      onPageChange(validCurrentPage + 1);
    }
  };

  const isPrevDisabled = disabled || validCurrentPage <= 1;
  const isNextDisabled = disabled || validCurrentPage >= totalPages;

  return (
    <div className={styles.paginationBottom}>
      <div className={styles.leftInfoGroup}>
        <p>
          Showing {startItem} to {endItem} out of {totalItems} Entries
        </p>
        {onItemsPerPageChange && (
          <div className={styles.pageSizeSelector}>
            <span className={styles.pageSizeLabel}>Show:</span>
            <select
              className={styles.pageSizeSelect}
              value={itemsPerPage}
              onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
              disabled={disabled}
            >
              {(itemsPerPageOptions || [10, 20, 50, 100]).map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <span className={styles.pageSizeLabel}>Entries</span>
          </div>
        )}
      </div>
      <div className={styles.rightalignment}>
        <div
          className={`${styles.arrowBtn} ${isPrevDisabled ? styles.disabled : ""}`}
          onClick={isPrevDisabled ? undefined : handlePrev}
          title={isPrevDisabled ? "No previous page" : "Previous page"}
          role="button"
          tabIndex={isPrevDisabled ? -1 : 0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isPrevDisabled) {
              e.preventDefault();
              handlePrev();
            }
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M19 12L5 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <span
          className={`${styles.navText} ${isPrevDisabled ? styles.disabled : ""}`}
          onClick={isPrevDisabled ? undefined : handlePrev}
        >
          Previous
        </span>

        <PageInput
          page={validCurrentPage}
          totalPages={totalPages}
          onPageChange={onPageChange}
          disabled={disabled}
          size="md"
        />

        <span
          className={`${styles.navText} ${isNextDisabled ? styles.disabled : ""}`}
          onClick={isNextDisabled ? undefined : handleNext}
        >
          Next
        </span>

        <div
          className={`${styles.arrowBtn} ${styles.arrowNext} ${isNextDisabled ? styles.disabled : ""}`}
          onClick={isNextDisabled ? undefined : handleNext}
          title={isNextDisabled ? "No next page" : "Next page"}
          role="button"
          tabIndex={isNextDisabled ? -1 : 0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !isNextDisabled) {
              e.preventDefault();
              handleNext();
            }
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M19 12L5 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}

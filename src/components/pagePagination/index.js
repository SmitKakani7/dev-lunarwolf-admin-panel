import React from "react";
import styles from "./pagePagination.module.scss";

export default function PagePagination({
  currentPage,
  totalPages,
  itemsPerPage,
  totalItems,
  onPageChange,
}) {
  if (totalPages === 0) return null;

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const handlePrev = () => {
    if (currentPage > 1) onPageChange(currentPage - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages) onPageChange(currentPage + 1);
  };

  const isPrevDisabled = currentPage === 1;
  const isNextDisabled = currentPage === totalPages;

  return (
    <div className={styles.paginationBottom}>
      <p>
        Showing {startItem} to {endItem} out of {totalItems} Entries
      </p>
      <div className={styles.rightalignment}>
        <div 
          onClick={isPrevDisabled ? null : handlePrev} 
          style={{ 
            cursor: isPrevDisabled ? "not-allowed" : "pointer", 
            opacity: isPrevDisabled ? 0.4 : 1,
            pointerEvents: isPrevDisabled ? "none" : "auto",
            display: "inline-flex",
            alignItems: "center"
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M19 12L5 12" stroke="#323232" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M12 19L5 12L12 5" stroke="#323232" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>

        <span>Previous</span>

        <div className={styles.size}>{currentPage}</div>

        <span>Next</span>

        <div 
          onClick={isNextDisabled ? null : handleNext} 
          style={{ 
            cursor: isNextDisabled ? "not-allowed" : "pointer", 
            opacity: isNextDisabled ? 0.4 : 1,
            pointerEvents: isNextDisabled ? "none" : "auto",
            display: "inline-flex",
            alignItems: "center"
          }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M19 12L5 12" stroke="#323232" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            <path d="M12 19L5 12L12 5" stroke="#323232" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}


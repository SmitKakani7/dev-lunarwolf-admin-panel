"use client";
import React from "react";
import styles from "./commonTable.module.scss";
import TableSkeleton from "@/components/tableSkeleton";
import NoDataFound from "@/components/noDataFound";

/**
 * CommonTable
 * @param {string[]} columns - header labels
 * @param {React.ReactNode[][]} rows - array of row cell arrays (each cell is a ReactNode)
 * @param {boolean} loading
 * @param {string} emptyMessage
 * @param {string} emptyDescription
 */
export default function CommonTable({
  columns = [],
  rows = [],
  loading = false,
  emptyMessage = "No data found",
  emptyDescription = "Try adjusting your search.",
}) {
  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className={styles.skeletonTd}>
                <TableSkeleton rows={8} columns={columns.length} />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: "center", padding: "48px 16px" }}>
                <NoDataFound message={emptyMessage} description={emptyDescription} />
              </td>
            </tr>
          ) : (
            rows.map((cells, rowIdx) => (
              <tr key={rowIdx}>
                {cells.map((cell, colIdx) => (
                  <td key={colIdx}>{cell}</td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

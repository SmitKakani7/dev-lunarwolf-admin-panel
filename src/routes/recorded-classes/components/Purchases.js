"use client";
import React from "react";
import Link from "next/link";
import PagePagination from "@/components/pagePagination";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { ADMIN_PAGE_SIZE, PURCHASE_STATUS_OPTIONS, ROUTES } from "../constants";
import { useApiData } from "../hooks/useApiData";
import { useQueryFilters } from "../hooks/useQueryFilters";
import { DebouncedInput, FilterSelect, TextInput } from "../shared/fields";
import { Badge, ActionButton, ErrorState, PageHeader, StateMessage, TableSkeleton } from "../shared/ui";
import { formatDate, formatPrice } from "../utils/format";
import styles from "../styles/admin.module.scss";

const FILTER_NAMES = ["search", "class_id", "date_from", "date_to", "status"];

/**
 * Without GET /admin/recorded-classes/purchases on the server, the request is read as
 * /admin/recorded-classes/{class_id} and fails with "invalid UUID" (or 404/405 later).
 * The class filter only ever sends real ids, so a UUID error here means the endpoint is missing.
 */
const isMissingEndpoint = (error) =>
  [404, 405].includes(error?.status) || (error?.status === 422 && /uuid/i.test(error?.message || ""));

function PurchaseRow({ purchase }) {
  const isRefunded = purchase.is_refunded || purchase.status === "refunded";
  return (
    <tr>
      <td>
        <strong>{purchase.user_name || purchase.user_email}</strong>
        <small>{purchase.user_email}</small>
      </td>
      <td>
        {purchase.class_id ? (
          <Link href={ROUTES.classTab(purchase.class_id, "students")}>{purchase.class_title}</Link>
        ) : (
          purchase.class_title || "—"
        )}
      </td>
      <td className={styles.numeric}>{formatPrice(purchase.amount)}</td>
      <td>{formatDate(purchase.purchased_at || purchase.created_at)}</td>
      <td>
        <small>{purchase.wallet_transaction_id || "—"}</small>
      </td>
      <td>
        <Badge tone={isRefunded ? "danger" : "success"}>{isRefunded ? "Refunded" : "Paid"}</Badge>
      </td>
    </tr>
  );
}

export default function Purchases() {
  const { filters, setFilters, clearFilters, hasFilters } = useQueryFilters(FILTER_NAMES);
  const classes = useApiData("admin-class-options", () => adminClassesApi.list({ limit: 100 }));
  const params = { ...filters, limit: ADMIN_PAGE_SIZE };
  const { data: purchases, meta, error, loading, reload } = useApiData(
    `purchases-${JSON.stringify(params)}`,
    () => adminClassesApi.purchases(params),
  );
  const classOptions = (classes.data || []).map(({ id, title }) => ({ value: id, label: title }));

  return (
    <div className={styles.page}>
      <PageHeader
        title="Purchases"
        subtitle="Every paid enrollment across all classes."
        back={
          <Link href={ROUTES.list} className={styles.backLink}>
            Recorded classes
          </Link>
        }
      />

      <div className={`${styles.filters} ${styles.filtersInline}`} role="search">
        <DebouncedInput
          isSearch
          value={filters.search}
          label="Search name or email"
          onChange={(search) => setFilters({ search })}
        />
        <FilterSelect
          label="Class"
          value={filters.class_id}
          placeholder={classes.error ? "Classes unavailable" : "All classes"}
          disabled={!classes.data}
          options={classOptions}
          onChange={(value) => setFilters({ class_id: value })}
        />
        <FilterSelect
          label="Status"
          value={filters.status}
          placeholder="Any status"
          options={PURCHASE_STATUS_OPTIONS}
          onChange={(value) => setFilters({ status: value })}
        />
        <TextInput
          type="date"
          className={styles.dateFilter}
          title="From date"
          aria-label="From date"
          value={filters.date_from}
          max={filters.date_to || undefined}
          onChange={(value) => setFilters({ date_from: value })}
        />
        <TextInput
          type="date"
          className={styles.dateFilter}
          title="To date"
          aria-label="To date"
          value={filters.date_to}
          min={filters.date_from || undefined}
          onChange={(value) => setFilters({ date_to: value })}
        />
        {hasFilters && (
          <ActionButton variant="secondary" onClick={clearFilters}>
            Clear filters
          </ActionButton>
        )}
      </div>

      {meta && (
        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>Revenue (USD)</dt>
            <dd>{formatPrice(meta.total_revenue)}</dd>
          </div>
          <div className={styles.stat}>
            <dt>Purchases</dt>
            <dd>{meta.total ?? 0}</dd>
          </div>
        </dl>
      )}

      {loading && <TableSkeleton />}
      {error && isMissingEndpoint(error) && (
        <StateMessage
          title="Purchases are not available yet"
          text="The server does not have the purchases list yet. It will show here once the backend adds it."
        />
      )}
      {error && !isMissingEndpoint(error) && <ErrorState error={error} onRetry={reload} />}
      {purchases?.length === 0 && (
        <StateMessage title={hasFilters ? "No purchases match these filters" : "No purchases yet"} />
      )}
      {purchases?.length > 0 && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Student</th>
                <th>Class</th>
                <th className={styles.numeric}>Amount</th>
                <th>Date</th>
                <th>Wallet transaction</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((purchase) => (
                <PurchaseRow key={purchase.id} purchase={purchase} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {meta?.total > 0 && (
        <PagePagination
          currentPage={meta.page}
          totalPages={meta.pages}
          itemsPerPage={meta.limit}
          totalItems={meta.total}
          onPageChange={(page) => setFilters({ page })}
        />
      )}
    </div>
  );
}

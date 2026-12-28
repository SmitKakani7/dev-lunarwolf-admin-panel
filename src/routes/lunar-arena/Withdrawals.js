"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, LockKeyhole, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { approveWithdrawal, getWithdrawals, rejectWithdrawal } from "@/api/tournaments";
import { useArena } from "./ArenaLayout";
import {
  ConfirmDialog,
  DataTable,
  ErrorState,
  Field,
  Filters,
  PageHeading,
  PaginationBar,
  ReconnectingPill,
  StatusBadge,
  TableSkeleton,
} from "./components";
import {
  extractListData,
  formatDate,
  getErrorMessage,
  money,
} from "./model";
import styles from "./arena.module.scss";

function CopyButton({ value, label, toastMessage = "Copied to clipboard" }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(toastMessage);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Couldn't copy. Select the full value manually.");
    }
  }

  return (
    <button className={styles.iconButton} type="button" aria-label={label} onClick={handleCopy}>
      {copied ? (
        <Check size={15} className={styles.profit} aria-hidden="true" />
      ) : (
        <Copy size={15} aria-hidden="true" />
      )}
    </button>
  );
}

function WithdrawalReview({ review, submitting, error, onClose, onSubmit }) {
  const [value, setValue] = useState("");
  const { item, approving, trigger } = review;
  const label = approving ? "Transaction hash" : "Rejection reason";
  const userLabel = item.user_email || item.email || item.user_name || "User";
  const network = item.network || item.chain || "—";
  const address = item.wallet_address || item.address || "";
  const currency = item.crypto_currency || "USDT";
  const tooShort = approving ? value.trim().length < 5 : value.trim().length < 3;

  return (
    <ConfirmDialog
      title={approving ? "Approve withdrawal" : "Reject withdrawal"}
      description={
        approving
          ? "Enter the transaction hash of a payment you have already sent (at least 5 characters)."
          : "The user will see this reason and the money returns to their wallet (at least 3 characters)."
      }
      returnFocus={trigger}
      onClose={onClose}
      onConfirm={() => onSubmit(value.trim())}
      confirmLabel={approving ? "Mark as paid" : "Reject withdrawal"}
      disabled={tooShort}
      submitting={submitting}
      error={error}
      danger={!approving}
    >
      <dl className={styles.review}>
        <div>
          <dt>User</dt>
          <dd>{userLabel}</dd>
        </div>
        <div>
          <dt>Amount</dt>
          <dd>
            {money(item.amount, true)} {currency}
          </dd>
        </div>
        <div>
          <dt>Network</dt>
          <dd>{network}</dd>
        </div>
        <div>
          <dt>Full address</dt>
          <dd className={styles.address}>
            <div className={styles.inlineCell} style={{ justifyContent: "flex-end" }}>
              <span className={styles.mono}>{address}</span>
              {address && (
                <CopyButton
                  value={address}
                  label={`Copy address for ${userLabel}`}
                  toastMessage="Address copied"
                />
              )}
            </div>
          </dd>
        </div>
      </dl>
      <Field name="withdrawal-review-value" label={label}>
        {approving ? (
          <input
            id="withdrawal-review-value"
            required
            minLength={5}
            disabled={submitting}
            value={value}
            placeholder="e.g. 0x… or TRC20 TxID"
            onChange={(event) => setValue(event.target.value)}
          />
        ) : (
          <textarea
            id="withdrawal-review-value"
            required
            minLength={3}
            disabled={submitting}
            value={value}
            rows={3}
            placeholder="Explain why this withdrawal was rejected"
            onChange={(event) => setValue(event.target.value)}
          />
        )}
      </Field>
    </ConfirmDialog>
  );
}

export default function Withdrawals() {
  const { canAccessWithdrawals, subscribe, setPendingWithdrawals, refreshPendingWithdrawals } =
    useArena();
  const [status, setStatus] = useState("PENDING");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);

  const [review, setReview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const submitLockRef = useRef(false);
  const hasLoadedRef = useRef(false);

  const fetchWithdrawals = useCallback(
    async ({ background = false } = {}) => {
      if (!canAccessWithdrawals) return;
      if (!background && !hasLoadedRef.current) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await getWithdrawals({ status_filter: status, page, limit });
        const parsed = extractListData(data);
        setRows(parsed.items);
        setTotal(parsed.total);

        if (status === "PENDING") {
          setPendingWithdrawals(parsed.total);
        }

        hasLoadedRef.current = true;
        setError(null);
        setReconnecting(false);
      } catch (err) {
        const msg = getErrorMessage(err, "Unable to load withdrawal requests.");
        if (hasLoadedRef.current) {
          setReconnecting(true);
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [canAccessWithdrawals, status, page, limit, setPendingWithdrawals]
  );

  useEffect(() => {
    fetchWithdrawals();
  }, [fetchWithdrawals]);

  useEffect(() => {
    if (!canAccessWithdrawals) return undefined;
    const unsubscribe = subscribe((eventName) => {
      if (eventName === "withdrawal_approved" || eventName === "withdrawal_rejected") {
        fetchWithdrawals({ background: true });
      }
    });
    const handleVisibility = () => {
      if (!document.hidden) {
        fetchWithdrawals({ background: true });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [canAccessWithdrawals, subscribe, fetchWithdrawals]);

  if (!canAccessWithdrawals) {
    return (
      <>
        <PageHeading
          icon={WalletCards}
          title="Withdrawals"
          subtitle="Review, approve, or reject tournament withdrawal requests."
        />
        <p className={styles.notice} role="alert">
          <LockKeyhole size={17} aria-hidden="true" />
          The withdrawal desk requires the SETTINGS permission.
        </p>
      </>
    );
  }

  const filters = [
    { value: "PENDING", label: "Pending", count: status === "PENDING" ? total : undefined, dot: "warning" },
    { value: "APPROVED", label: "Approved", count: status === "APPROVED" ? total : undefined, dot: "success" },
    { value: "REJECTED", label: "Rejected", count: status === "REJECTED" ? total : undefined, dot: "danger" },
  ];

  async function handleSubmitReview(value) {
    if (!value || !review || submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setReviewError(null);

    try {
      if (review.approving) {
        await approveWithdrawal(review.item.id, value);
        toast.success("Withdrawal marked as paid");
      } else {
        await rejectWithdrawal(review.item.id, value);
        toast.success("Withdrawal rejected");
      }
      setReview(null);
      if (rows.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await Promise.all([
          fetchWithdrawals({ background: true }),
          refreshPendingWithdrawals(),
        ]);
      }
      if (rows.length === 1 && page > 1) {
        refreshPendingWithdrawals();
      }
    } catch (err) {
      const msg = getErrorMessage(err, "Unable to update withdrawal.");
      setReviewError(msg);
      toast.error(msg);
      if (err?.status === 400 || err?.status === 409) {
        fetchWithdrawals({ background: true });
        refreshPendingWithdrawals();
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  const columns = [
    {
      key: "time",
      label: "Requested",
      nowrap: true,
      render: (item) => formatDate(item.created_at || item.requested_at || item.time),
    },
    {
      key: "email",
      label: "User",
      render: (item) => item.user_email || item.email || item.user_name || "—",
    },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      nowrap: true,
      render: (item) => (
        <strong>
          {money(item.amount, true)} {item.crypto_currency || "USDT"}
        </strong>
      ),
    },
    {
      key: "network",
      label: "Network",
      nowrap: true,
      render: (item) => (
        <span className={styles.networkTag}>{item.network || item.chain || "—"}</span>
      ),
    },
    {
      key: "address",
      label: "Address",
      nowrap: true,
      render: (item) => {
        const addr = item.wallet_address || item.address || "";
        const short = addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr || "—";
        const label = item.user_email || item.email || "user";
        return (
          <div className={styles.inlineCell}>
            <span className={styles.mono} title={addr}>
              {short}
            </span>
            {addr && (
              <CopyButton
                value={addr}
                label={`Copy address for ${label}`}
                toastMessage="Address copied"
              />
            )}
          </div>
        );
      },
    },
  ];

  if (status === "PENDING") {
    columns.push({
      key: "actions",
      label: "Actions",
      align: "right",
      nowrap: true,
      render: (item) => (
        <div className={styles.actionsEnd}>
          <button
            type="button"
            className={styles.approve}
            onClick={(event) => {
              setReviewError(null);
              setReview({ item, approving: true, trigger: event.currentTarget });
            }}
          >
            Approve
          </button>
          <button
            type="button"
            className={styles.danger}
            onClick={(event) => {
              setReviewError(null);
              setReview({ item, approving: false, trigger: event.currentTarget });
            }}
          >
            Reject
          </button>
        </div>
      ),
    });
  } else {
    columns.push(
      {
        key: "status",
        label: "Status",
        nowrap: true,
        render: (item) => <StatusBadge status={item.status} />,
      },
      {
        key: "review",
        label: status === "APPROVED" ? "Transaction hash" : "Rejection reason",
        render: (item) => {
          const hash = item.tx_hash || item.transaction_hash || item.hash;
          const userLabel = item.user_email || item.email || "user";
          if (status === "APPROVED" && hash) {
            return (
              <div className={styles.inlineCell}>
                <span className={styles.mono} title={hash}>
                  {hash.length > 18 ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : hash}
                </span>
                <CopyButton
                  value={hash}
                  label={`Copy transaction hash for ${userLabel}`}
                  toastMessage="Transaction hash copied"
                />
              </div>
            );
          }
          return (
            <span className={styles.address}>
              {item.rejection_reason || item.reason || "—"}
            </span>
          );
        },
      }
    );
  }

  return (
    <>
      <PageHeading
        icon={WalletCards}
        title="Withdrawals"
        subtitle="Review, approve, or reject tournament wallet withdrawal requests."
        actions={<ReconnectingPill visible={reconnecting} />}
      />
      <section className={styles.tablePanel} aria-label="Withdrawal requests">
        <div className={styles.toolbar} data-arena-focus tabIndex={-1}>
          <Filters
            label="Withdrawal status"
            items={filters}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setPage(1);
            }}
            hideZeroCount
          />
        </div>
        {loading ? (
          <TableSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => fetchWithdrawals()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              label="Withdrawal requests"
              empty={`No ${status.toLowerCase()} withdrawals.`}
            />
            <PaginationBar
              page={page}
              limit={limit}
              total={total}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </>
        )}
      </section>
      {review && (
        <WithdrawalReview
          review={review}
          submitting={submitting}
          error={reviewError}
          onClose={() => {
            if (!submitting) setReview(null);
          }}
          onSubmit={handleSubmitReview}
        />
      )}
    </>
  );
}

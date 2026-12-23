"use client";

import { useState } from "react";
import { Check, Copy, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { useArena } from "./ArenaLayout";
import { ConfirmDialog, DataTable, Field, Filters, PageHeading, StatusBadge } from "./components";
import { formatDate, money } from "./model";
import styles from "./arena.module.scss";

function WithdrawalReview({ review, onClose, onSubmit }) {
  const [value, setValue] = useState("");
  const { item, approving, trigger } = review;
  const label = approving ? "Transaction hash" : "Rejection reason";
  return (
    <ConfirmDialog title={approving ? "Approve withdrawal" : "Reject withdrawal"}
      description={approving ? "Enter the transaction hash of a payment already sent in the live workflow. This preview records a sample review only." : "In the live workflow, the user will see this reason and the money returns to their wallet."}
      returnFocus={trigger} onClose={onClose} onConfirm={() => onSubmit(value.trim())}
      confirmLabel={approving ? "Mark as paid" : "Reject withdrawal"} disabled={!value.trim()} danger={!approving}>
      <dl className={styles.review}>
        <div><dt>User</dt><dd>{item.email}</dd></div>
        <div><dt>Amount</dt><dd>{money(item.amount, true)}</dd></div>
        <div><dt>Network</dt><dd>{item.network}</dd></div>
        <div><dt>Full address</dt><dd className={styles.address}>{item.address}</dd></div>
      </dl>
      <Field name="withdrawal-review-value" label={label}>
        {approving
          ? <input id="withdrawal-review-value" required value={value} placeholder="e.g. 0x… or TRC20 TxID" onChange={event => setValue(event.target.value)} />
          : <textarea id="withdrawal-review-value" required value={value} rows={3} placeholder="Explain why this withdrawal was rejected" onChange={event => setValue(event.target.value)} />}
      </Field>
    </ConfirmDialog>
  );
}

function CopyButton({ value, label, toastMessage = "Copied to clipboard" }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(toastMessage);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Couldn’t copy. Select the full value manually.");
    }
  }

  return (
    <button className={styles.iconButton} type="button" aria-label={label} onClick={handleCopy}>
      {copied ? <Check size={15} className={styles.profit} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
    </button>
  );
}

export default function Withdrawals() {
  const { withdrawals, reviewWithdrawal } = useArena();
  const [status, setStatus] = useState("PENDING");
  const [review, setReview] = useState(null);
  const pending = withdrawals.filter(item => item.status === "PENDING").length;
  const approved = withdrawals.filter(item => item.status === "APPROVED").length;
  const rejected = withdrawals.filter(item => item.status === "REJECTED").length;
  const filters = [
    { value: "PENDING", label: "Pending", count: pending, dot: "warning" },
    { value: "APPROVED", label: "Approved", count: approved, dot: "success" },
    { value: "REJECTED", label: "Rejected", count: rejected, dot: "danger" }
  ];

  function submit(value) {
    if (!value) return;
    const approving = review.approving;
    reviewWithdrawal(review.item.id, approving ? { status: "APPROVED", hash: value } : { status: "REJECTED", reason: value });
    setReview(null);
    toast.success(approving ? "Withdrawal marked as paid in preview" : "Withdrawal rejected in preview");
  }

  const columns = [
    { key: "time", label: "Requested (IST)", nowrap: true, render: item => formatDate(item.time) },
    { key: "email", label: "User" },
    { key: "amount", label: "Amount", align: "right", nowrap: true, render: item => <strong>{money(item.amount, true)}</strong> },
    { key: "network", label: "Network", nowrap: true, render: item => <span className={styles.networkTag}>{item.network}</span> },
    { key: "address", label: "Address", nowrap: true, render: item => (
      <div className={styles.inlineCell}>
        <span className={styles.mono} title={item.address}>{item.address.slice(0, 6) + "…" + item.address.slice(-4)}</span>
        <CopyButton value={item.address} label={"Copy address for " + item.email} toastMessage="Address copied" />
      </div>
    ) }
  ];
  if (status === "PENDING") {
    columns.push({ key: "actions", label: "Actions", align: "right", nowrap: true, render: item => (
      <div className={styles.actionsEnd}>
        <button type="button" className={styles.approve} onClick={event => setReview({ item, approving: true, trigger: event.currentTarget })}>Approve</button>
        <button type="button" className={styles.danger} onClick={event => setReview({ item, approving: false, trigger: event.currentTarget })}>Reject</button>
      </div>
    ) });
  } else {
    columns.push(
      { key: "status", label: "Status", nowrap: true, render: item => <StatusBadge status={item.status} /> },
      { key: "review", label: status === "APPROVED" ? "Transaction hash" : "Rejection reason", render: item => (
        status === "APPROVED" && item.hash ? (
          <div className={styles.inlineCell}>
            <span className={styles.mono} title={item.hash}>{item.hash.length > 18 ? item.hash.slice(0, 8) + "…" + item.hash.slice(-6) : item.hash}</span>
            <CopyButton value={item.hash} label={"Copy transaction hash for " + item.email} toastMessage="Transaction hash copied" />
          </div>
        ) : <span className={styles.address}>{item.reason || "—"}</span>
      ) }
    );
  }

  return (
    <>
      <PageHeading
        icon={WalletCards}
        title="Withdrawals"
        subtitle="Review, approve, or reject tournament withdrawal requests."
        preview
      />
      <section className={styles.tablePanel} aria-label="Withdrawal requests">
        <div className={styles.toolbar} data-arena-focus tabIndex={-1}><Filters label="Withdrawal status" items={filters} value={status} onChange={setStatus} hideZeroCount /></div>
        <DataTable columns={columns} rows={withdrawals.filter(item => item.status === status)} label="Withdrawal requests"
          empty={"No " + status.toLowerCase() + " withdrawals."} />
      </section>
      {review && <WithdrawalReview review={review} onClose={() => setReview(null)} onSubmit={submit} />}
    </>
  );
}

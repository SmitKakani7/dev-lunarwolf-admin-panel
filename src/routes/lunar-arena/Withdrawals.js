"use client";

import { useState } from "react";
import { Copy, WalletCards } from "lucide-react";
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
          ? <input id="withdrawal-review-value" required value={value} onChange={event => setValue(event.target.value)} />
          : <textarea id="withdrawal-review-value" required value={value} rows={3} onChange={event => setValue(event.target.value)} />}
      </Field>
    </ConfirmDialog>
  );
}

async function copyAddress(address) {
  try {
    await navigator.clipboard.writeText(address);
    toast.success("Address copied");
  } catch {
    toast.error("Couldn’t copy the address. Select the full address in the review dialog.");
  }
}

export default function Withdrawals() {
  const { withdrawals, reviewWithdrawal } = useArena();
  const [status, setStatus] = useState("PENDING");
  const [review, setReview] = useState(null);
  const pending = withdrawals.filter(item => item.status === "PENDING").length;
  const filters = [
    { value: "PENDING", label: "Pending", count: pending },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" }
  ];

  function submit(value) {
    if (!value) return;
    const approving = review.approving;
    reviewWithdrawal(review.item.id, approving ? { status: "APPROVED", hash: value } : { status: "REJECTED", reason: value });
    setReview(null);
    toast.success(approving ? "Withdrawal marked as paid in preview" : "Withdrawal rejected in preview");
  }

  const columns = [
    { key: "time", label: "Requested (IST)", render: item => formatDate(item.time) },
    { key: "email", label: "User" },
    { key: "amount", label: "Amount", render: item => <strong>{money(item.amount, true)}</strong> },
    { key: "network", label: "Network" },
    { key: "address", label: "Address", render: item => (
      <div className={styles.actions}>
        <span className={styles.address} title={item.address}>{item.address.slice(0, 6) + "…" + item.address.slice(-4)}</span>
        <button className={styles.iconButton} type="button" aria-label={"Copy address for " + item.email} onClick={() => copyAddress(item.address)}><Copy size={16} /></button>
      </div>
    ) }
  ];
  if (status === "PENDING") {
    columns.push({ key: "actions", label: "Actions", render: item => (
      <div className={styles.actions}>
        <button type="button" className={styles.secondary} onClick={event => setReview({ item, approving: true, trigger: event.currentTarget })}>Approve</button>
        <button type="button" className={styles.danger} onClick={event => setReview({ item, approving: false, trigger: event.currentTarget })}>Reject</button>
      </div>
    ) });
  } else {
    columns.push(
      { key: "status", label: "Status", render: item => <StatusBadge status={item.status} /> },
      { key: "review", label: status === "APPROVED" ? "Transaction hash" : "Rejection reason", render: item => <span className={styles.address}>{item.hash || item.reason}</span> }
    );
  }

  return (
    <>
      <PageHeading icon={WalletCards} title="Withdrawals" />
      <section className={styles.tablePanel} aria-label="Withdrawal requests">
        <div className={styles.toolbar} data-arena-focus tabIndex={-1}><Filters label="Withdrawal status" items={filters} value={status} onChange={setStatus} /></div>
        <DataTable columns={columns} rows={withdrawals.filter(item => item.status === status)} label="Withdrawal requests"
          empty={"No " + status.toLowerCase() + " withdrawals."} />
      </section>
      {review && <WithdrawalReview review={review} onClose={() => setReview(null)} onSubmit={submit} />}
    </>
  );
}

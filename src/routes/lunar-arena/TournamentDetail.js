"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CircleDollarSign, Clock, Coins, MoreHorizontal, Pencil, Search, ShieldAlert, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { useArena } from "./ArenaLayout";
import { BackLink, ConfirmDialog, DataTable, EmptyState, Field, Filters, PageHeading, StatusBadge, useClock } from "./components";
import { arenaPath, entryTotals, formatDate, formatTradingDay, getSchedule, money, ordinal, prizeTotal } from "./model";
import styles from "./arena.module.scss";

const tabs = [{ value: "accounts", label: "Accounts" }, { value: "settings", label: "Settings" }, { value: "history", label: "History" }];
const accountFilters = [
  ["ALL", "All statuses"], ["PROVISIONING", "Creating account"], ["ACTIVE", "Active"],
  ["BLOCKED", "Blocked"], ["DISQUALIFIED", "Disqualified"], ["REFUNDED", "Refunded"]
];

function AuditLog({ history }) {
  return <DataTable label="Audit history" rows={history} empty="No activity has been recorded." columns={[
    { key: "time", label: "Time (IST)", nowrap: true, render: item => formatDate(item.time) },
    { key: "by", label: "Who", nowrap: true },
    { key: "action", label: "Action", nowrap: true, render: item => <strong>{item.action}</strong> },
    { key: "details", label: "Details" }
  ]} />;
}

function EntriesTable({ tournament, onAction }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [menu, setMenu] = useState(null);
  const canDisqualify = ["OPEN", "LIVE", "SETTLING"].includes(tournament.status);
  const search = query.trim().toLowerCase();

  useEffect(() => {
    if (!menu) return;
    const handlePointerDown = (event) => {
      if (!event.target.closest?.("[data-row-menu]")) setMenu(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menu]);

  const rows = tournament.accounts.filter(entry => {
    const matchesStatus = filter === "ALL" || entry.status === filter || (filter === "BLOCKED" && entry.status === "BLOCKING");
    return matchesStatus && [entry.name, entry.email, entry.login].some(value => value.toLowerCase().includes(search));
  });

  return (
    <>
      <div className={styles.accountFilters}>
        <label className={styles.searchLabel}>
          <span>Search accounts</span>
          <div className={styles.searchBox}>
            <Search size={15} aria-hidden="true" />
            <input type="search" placeholder="Name, email or MT5 login" value={query} onChange={event => setQuery(event.target.value)} />
          </div>
        </label>
        <label>
          <span>Account status</span>
          <select value={filter} onChange={event => setFilter(event.target.value)}>
            {accountFilters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <span className={styles.resultMeta}>
          Showing {rows.length} of {tournament.accounts.length} {tournament.accounts.length === 1 ? "account" : "accounts"}
        </span>
      </div>
      <DataTable label="Tournament accounts" rows={rows} empty="No accounts match these filters." columns={[
        { key: "rank", label: "Rank", align: "right", nowrap: true, render: entry => entry.rank ? "#" + entry.rank : "—" },
        { key: "name", label: "Trader", render: entry => <><strong>{entry.name}</strong><small className={styles.cellSub}>{entry.email}</small></> },
        { key: "login", label: "MT5 login", nowrap: true, render: entry => entry.login ? <span className={styles.mono}>{entry.login}</span> : "—" },
        { key: "equity", label: "Equity", align: "right", nowrap: true, render: entry => entry.equity === null ? "—" : money(entry.equity, true) },
        { key: "pnl", label: "Profit / loss", align: "right", nowrap: true, render: entry => entry.pnl === null ? "—" : (
          <span className={entry.pnl < 0 ? styles.loss : styles.profit}>{entry.pnl < 0 ? "−" : "+"}{money(Math.abs(entry.pnl), true)}</span>
        ) },
        { key: "status", label: "Status", nowrap: true, render: entry => <StatusBadge status={entry.status} /> },
        { key: "unblocks", label: "Unblocks", align: "right", nowrap: true, render: entry => entry.unblocks + " of " + tournament.settings.maxUnblocks },
        { key: "actions", label: "Actions", align: "right", nowrap: true, render: entry => (
          <div className={styles.rowActions} data-row-menu>
            <button type="button" className={styles.iconButton} aria-label={"Actions for " + entry.name} aria-expanded={menu === entry.id}
              onClick={() => setMenu(menu === entry.id ? null : entry.id)}><MoreHorizontal size={19} /></button>
            {menu === entry.id && (
              <div className={styles.actionMenu} role="menu">
                <button type="button" role="menuitem" onClick={event => { onAction("history", entry, event.currentTarget.parentElement.previousElementSibling); setMenu(null); }}>View history</button>
                {canDisqualify && !["DISQUALIFIED", "REFUNDED"].includes(entry.status) && (
                  <button type="button" role="menuitem" className={styles.loss} onClick={event => { onAction("disqualify", entry, event.currentTarget.parentElement.previousElementSibling); setMenu(null); }}>Disqualify</button>
                )}
              </div>
            )}
          </div>
        ) }
      ]} />
    </>
  );
}

function TournamentSettings({ tournament, editable }) {
  const settings = tournament.settings;
  const schedule = getSchedule(settings);
  const sections = [
    ["Basics", [["Title", settings.title], ["Description", settings.description]]],
    ["Schedule", [
      ["Entries open (IST)", formatDate(settings.entryOpens && settings.entryOpens + "Z")],
      ["Entries close (IST)", formatDate(settings.entryCloses && settings.entryCloses + "Z")],
      ["Start (IST)", formatDate(settings.start && settings.start + "Z")],
      ["End (IST)", formatDate(schedule.end)], ["Market-open days", settings.tradingDays],
      ["Daily end time (UTC)", settings.dailyEnd], ["Holidays", settings.holidays.map(formatTradingDay).join(", ") || "None"]
    ]],
    ["Entry", [
      ["Entry fee", money(settings.entryFee)], ["Demo balance", money(settings.demoBalance)], ["Leverage", "1:" + settings.leverage],
      ["Min entries", settings.minEntries], ["Max entries", settings.maxEntries || "No limit"]
    ]],
    ["Block rules", [["Block at loss of", settings.blockPercent + "%"], ["Unblock fee", money(settings.unblockFee)], ["Max unblocks", settings.maxUnblocks]]],
    ["Prizes", settings.prizes.map((prize, index) => [ordinal(index + 1) + " place", money(prize)])]
  ];
  return (
    <div className={styles.settings}>
      {editable && <div className={styles.actionsEnd}><Link className={styles.secondary} href={arenaPath + "/" + tournament.id + "/edit"}><Pencil size={15} aria-hidden="true" /> Edit tournament</Link></div>}
      <div className={styles.settingsGrid}>
        {sections.map(([title, values]) => (
          <section key={title} className={styles.settingsCard}><h2>{title}</h2>
            <dl className={styles.review}>{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>
          </section>
        ))}
      </div>
    </div>
  );
}

function Countdown({ tournament, now }) {
  const live = tournament.status === "LIVE";
  if ((!live && tournament.status !== "OPEN") || now === null) return null;
  const timestamp = live ? getSchedule(tournament.settings).end : tournament.settings.start + "Z";
  const minutes = Math.max(0, Math.ceil((Date.parse(timestamp) - now) / 60000));
  if (!Number.isFinite(minutes)) return null;
  if (!minutes) return <span className={styles.countdownPill}><Clock size={13} aria-hidden="true" />{live ? "Scheduled end reached" : "Scheduled start reached"}</span>;
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  return <span className={styles.countdownPill}><Clock size={13} aria-hidden="true" />{live ? "Ends in " : "Starts in "}{days}d {hours}h {minutes % 60}m</span>;
}

export default function TournamentDetail({ id }) {
  const { tournaments, updateTournament, audit } = useArena();
  const tournament = tournaments.find(item => item.id === id);
  const [tab, setTab] = useState("accounts");
  const [dialog, setDialog] = useState(null);
  const [reason, setReason] = useState("");
  const now = useClock();
  if (!tournament) return <><BackLink /><EmptyState title="Tournament unavailable." /></>;

  const editable = ["DRAFT", "OPEN"].includes(tournament.status);
  const cancellable = ["DRAFT", "OPEN", "LIVE"].includes(tournament.status);
  const totals = entryTotals(tournament);
  const provisioning = tournament.accounts.filter(entry => entry.status === "PROVISIONING").length;
  const stats = [
    ["Entries", totals.entries, Users],
    ["Entry fees", money(totals.entryFees), CircleDollarSign],
    ["Unblock fees", money(totals.unblockFees), Coins],
    ["Prizes", money(prizeTotal(tournament.settings)), Trophy],
    ["Blocked now", totals.blocked, ShieldAlert]
  ];

  function showDialog(type, entry, trigger) {
    setReason("");
    setDialog({ type, entry, trigger });
  }

  function confirm() {
    const cancelling = dialog.type === "cancel";
    const action = cancelling ? "Tournament cancelled" : "Account disqualified";
    const event = audit(action, reason.trim(), dialog.entry?.id);
    updateTournament(id, current => ({
      ...current,
      ...(cancelling ? { status: "CANCELLED", cancellationReason: reason.trim() } : {}),
      accounts: current.accounts.map(entry => {
        if (cancelling) return { ...entry, status: "REFUNDED" };
        return entry.id === dialog.entry.id ? { ...entry, status: "DISQUALIFIED" } : entry;
      }),
      history: [event, ...current.history]
    }));
    toast.success(action + " in preview");
    setDialog(null);
  }

  return (
    <>
      <BackLink />
      <PageHeading icon={Trophy} title={tournament.settings.title} preview actions={cancellable && (
        <button type="button" className={styles.danger} onClick={event => showDialog("cancel", null, event.currentTarget)}>Cancel tournament</button>
      )}>
        <StatusBadge tournament={tournament} now={now} /><Countdown tournament={tournament} now={now} />
      </PageHeading>
      {provisioning > 0 && (
        <p className={styles.notice} role="status"><AlertTriangle size={18} aria-hidden="true" />{provisioning === 1 ? "1 account is still being created." : provisioning + " accounts are still being created."}</p>
      )}
      {tournament.cancellationReason && <p className={styles.notice}>Cancellation reason: {tournament.cancellationReason}</p>}
      <div className={styles.stats}>
        {stats.map(([label, value, Icon]) => {
          const isAlert = label === "Blocked now" && totals.blocked > 0;
          return (
            <div key={label} className={styles.stat} data-alert={isAlert ? "true" : undefined}>
              <span className={styles.statLabel}>{label}</span>
              <span className={styles.statIcon}><Icon size={16} aria-hidden="true" /></span>
              <strong>{value}</strong>
            </div>
          );
        })}
      </div>
      <section className={styles.tablePanel} aria-label="Tournament detail">
        <div className={styles.toolbar} data-arena-focus tabIndex={-1}><Filters label="Tournament detail section" items={tabs} value={tab} onChange={setTab} /></div>
        {tab === "accounts" && <EntriesTable tournament={tournament} onAction={showDialog} />}
        {tab === "settings" && <TournamentSettings tournament={tournament} editable={editable} />}
        {tab === "history" && <AuditLog history={tournament.history} />}
      </section>
      {dialog && (
        <ConfirmDialog title={dialog.type === "cancel" ? "Cancel tournament?" : dialog.type === "history" ? "History for " + dialog.entry.name : "Disqualify " + dialog.entry.name + "?"}
          description={dialog.type === "cancel"
            ? (totals.entries === 1 ? "1 user will be refunded " : totals.entries + " users will be refunded ") + money(totals.entryFees + totals.unblockFees) + " in entry and unblock fees in the live workflow. This can’t be undone."
            : dialog.type === "history" ? dialog.entry.email : "This account will be excluded from prize eligibility."}
          returnFocus={dialog.trigger} onClose={() => setDialog(null)} onConfirm={dialog.type === "history" ? undefined : confirm}
          confirmLabel={dialog.type === "cancel" ? "Cancel tournament" : "Disqualify account"} danger disabled={!reason.trim()}>
          {dialog.type === "history" ? <AuditLog history={tournament.history.filter(event => event.entryId === dialog.entry.id)} /> : (
            <Field name="action-reason" label="Reason">
              <textarea
                id="action-reason"
                required
                value={reason}
                rows={3}
                placeholder={dialog.type === "cancel" ? "Explain why this tournament is being cancelled" : "Explain why this account is being disqualified"}
                onChange={event => setReason(event.target.value)}
              />
            </Field>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

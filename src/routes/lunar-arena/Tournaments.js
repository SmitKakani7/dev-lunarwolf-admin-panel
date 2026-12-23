"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, Trophy } from "lucide-react";
import { useArena } from "./ArenaLayout";
import { DataTable, Filters, PageHeading, StatusBadge, useClock } from "./components";
import { arenaPath, formatDate, getSchedule, money, prizeTotal } from "./model";
import styles from "./arena.module.scss";

const filters = [
  { value: "ALL", label: "All" }, { value: "DRAFT", label: "Draft" },
  { value: "OPEN", label: "Open" }, { value: "LIVE", label: "Live" },
  { value: "SETTLING", label: "Calculating results" }, { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" }
];

export default function Tournaments() {
  const { tournaments } = useArena();
  const [filter, setFilter] = useState("ALL");
  const now = useClock();
  const rows = tournaments.filter(item => filter === "ALL" || item.status === filter);
  const columns = [
    { key: "title", label: "Title", render: item => <strong>{item.settings.title}</strong> },
    { key: "status", label: "Status", render: item => <StatusBadge tournament={item} now={now} /> },
    { key: "starts", label: "Starts (IST)", render: item => formatDate(item.settings.start ? item.settings.start + "Z" : null) },
    { key: "ends", label: "Ends (IST)", render: item => formatDate(getSchedule(item.settings).end) },
    { key: "joined", label: "Joined", render: item => item.accounts.length },
    { key: "entry", label: "Entry", render: item => money(item.settings.entryFee) },
    { key: "prizes", label: "Prizes", render: item => money(prizeTotal(item.settings)) },
    { key: "actions", label: "Actions", render: item => (
      <div className={styles.actions}>
        <Link className={styles.secondary} href={arenaPath + "/" + item.id} aria-label={"Open " + item.settings.title}>
          Open <ChevronRight size={15} aria-hidden="true" />
        </Link>
        {item.status === "DRAFT" && <Link className={styles.secondary} href={arenaPath + "/" + item.id + "/edit"} aria-label={"Edit " + item.settings.title}>Edit</Link>}
      </div>
    ) }
  ];

  return (
    <>
      <PageHeading icon={Trophy} title="Tournaments" actions={
        <Link className={styles.primary} href={arenaPath + "/new"}><Plus size={17} aria-hidden="true" /> Create tournament</Link>
      } />
      <section className={styles.tablePanel} aria-label="Tournament list">
        <div className={styles.toolbar}><Filters label="Tournament status" items={filters} value={filter} onChange={setFilter} /></div>
        <DataTable columns={columns} rows={rows} label="Tournaments" empty="No tournaments match this status." />
      </section>
    </>
  );
}

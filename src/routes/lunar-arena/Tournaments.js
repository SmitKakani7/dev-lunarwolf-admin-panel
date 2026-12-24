"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, Search, Trophy, X } from "lucide-react";
import { useArena } from "./ArenaLayout";
import { DataTable, Filters, PageHeading, StatusBadge, useClock } from "./components";
import { arenaPath, formatDate, getSchedule, money, prizeTotal } from "./model";
import styles from "./arena.module.scss";

const filters = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft", dot: "neutral" },
  { value: "OPEN", label: "Open", dot: "success" },
  { value: "LIVE", label: "Live", dot: "danger" },
  { value: "SETTLING", label: "Calculating results", dot: "warning", onlyWhenPresent: true },
  { value: "COMPLETED", label: "Completed", dot: "neutral" },
  { value: "CANCELLED", label: "Cancelled", dot: "neutral" }
];

export default function Tournaments() {
  const { tournaments } = useArena();
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const now = useClock();
  const counts = tournaments.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  const filterItems = filters
    .filter(item => !item.onlyWhenPresent || (counts[item.value] || 0) > 0 || filter === item.value)
    .map(item => ({
      ...item,
      count: item.value === "ALL" ? tournaments.length : counts[item.value] || 0
    }));
  const search = query.trim().toLowerCase();
  const rows = tournaments.filter(item => {
    const matchesStatus = filter === "ALL" || item.status === filter;
    const matchesSearch = !search || item.settings.title.toLowerCase().includes(search);
    return matchesStatus && matchesSearch;
  });
  const isFiltered = filter !== "ALL" || search !== "";
  const columns = [
    { key: "title", label: "Title", render: item => <Link className={styles.rowTitleLink} href={arenaPath + "/" + item.id}>{item.settings.title}</Link> },
    { key: "status", label: "Status", nowrap: true, render: item => <StatusBadge tournament={item} now={now} /> },
    { key: "starts", label: "Starts (IST)", nowrap: true, render: item => formatDate(item.settings.start ? item.settings.start + "Z" : null) },
    { key: "ends", label: "Ends (IST)", nowrap: true, render: item => formatDate(getSchedule(item.settings).end) },
    { key: "joined", label: "Joined", align: "right", nowrap: true, render: item => item.status === "DRAFT" ? "—" : item.accounts.length },
    { key: "entry", label: "Entry", align: "right", nowrap: true, render: item => money(item.settings.entryFee) },
    { key: "prizes", label: "Prizes", align: "right", nowrap: true, render: item => <strong>{money(prizeTotal(item.settings))}</strong> },
    { key: "actions", label: "Actions", align: "right", nowrap: true, render: item => (
      <div className={styles.actionsEnd}>
        <Link className={styles.secondary} href={arenaPath + "/" + item.id} aria-label={"Open " + item.settings.title}>
          Open <ChevronRight size={15} aria-hidden="true" />
        </Link>
        {item.status === "DRAFT" && <Link className={styles.secondary} href={arenaPath + "/" + item.id + "/edit"} aria-label={"Edit " + item.settings.title}>Edit</Link>}
      </div>
    ) }
  ];

  return (
    <>
      <PageHeading
        icon={Trophy}
        title="Tournaments"
        subtitle="Create, schedule, and manage trading competitions."
        preview
        actions={
          <Link className={styles.primary} href={arenaPath + "/new"}>
            <Plus size={17} aria-hidden="true" /> Create tournament
          </Link>
        }
      />
      <section className={styles.tablePanel} aria-label="Tournament list">
        <div className={styles.toolbar}>
          <Filters label="Tournament status" items={filterItems} value={filter} onChange={setFilter} hideZeroCount />
          <div className={styles.toolbarSearch}>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search tournaments…"
              aria-label="Search tournaments"
              value={query}
              onChange={event => setQuery(event.target.value)}
            />
            {query && (
              <button type="button" className={styles.clearSearch} aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          label="Tournaments"
          empty={isFiltered ? "No tournaments match your current filter." : "No tournaments created yet."}
          emptyAction={isFiltered ? (
            <button type="button" className={styles.secondary} onClick={() => { setFilter("ALL"); setQuery(""); }}>
              Show all tournaments
            </button>
          ) : (
            <Link className={styles.primary} href={arenaPath + "/new"}>
              <Plus size={16} aria-hidden="true" /> Create tournament
            </Link>
          )}
        />
      </section>
    </>
  );
}

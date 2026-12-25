"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, Search, Trophy, X } from "lucide-react";
import { getTournaments } from "@/api/tournaments";
import debounce from "@/utils/debounce";
import { useArena } from "./ArenaLayout";
import {
  DataTable,
  ErrorState,
  Filters,
  PageHeading,
  PaginationBar,
  ReconnectingPill,
  StatusBadge,
  TableSkeleton,
  useClock,
} from "./components";
import {
  arenaPath,
  extractListData,
  formatDate,
  getErrorMessage,
  money,
  prizeTotal,
} from "./model";
import styles from "./arena.module.scss";

const filters = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft", dot: "neutral" },
  { value: "OPEN", label: "Open", dot: "success" },
  { value: "LIVE", label: "Live", dot: "danger" },
  { value: "SETTLING", label: "Calculating results", dot: "warning", onlyWhenPresent: true },
  { value: "COMPLETED", label: "Completed", dot: "neutral" },
  { value: "CANCELLED", label: "Cancelled", dot: "neutral" },
];

const REFRESH_EVENTS = new Set([
  "tournament_started",
  "tournament_ended_early",
  "tournament_completed",
  "tournament_cancelled",
  "entry_confirmed",
  "entry_failed",
  "entry_refunded",
]);

export default function Tournaments() {
  const { subscribe } = useArena();
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [statusCounts, setStatusCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);

  const hasLoadedRef = useRef(false);
  const now = useClock();

  const applySearch = useMemo(
    () =>
      debounce((val) => {
        setDebouncedQuery(val);
        setPage(1);
      }, 300),
    []
  );

  useEffect(() => {
    return () => applySearch.cancel?.();
  }, [applySearch]);

  const fetchList = useCallback(
    async ({ background = false } = {}) => {
      if (!background && !hasLoadedRef.current) {
        setLoading(true);
        setError(null);
      }
      try {
        const data = await getTournaments({
          status: filter,
          search: debouncedQuery.trim(),
          page,
          limit,
        });
        const parsed = extractListData(data);
        setRows(parsed.items);
        setTotal(parsed.total);
        if (parsed.counts && typeof parsed.counts === "object") {
          setStatusCounts(parsed.counts);
        }
        hasLoadedRef.current = true;
        setError(null);
        setReconnecting(false);
      } catch (err) {
        const msg = getErrorMessage(err, "Unable to load tournaments.");
        if (hasLoadedRef.current) {
          setReconnecting(true);
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [filter, debouncedQuery, page, limit]
  );

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    return subscribe((eventName) => {
      if (REFRESH_EVENTS.has(eventName)) {
        fetchList({ background: true });
      }
    });
  }, [subscribe, fetchList]);

  // Poll every 15s while any visible tournament is active/live/settling
  // or while an OPEN tournament is close to / past its scheduled transition
  const hasActiveTournament = rows.some((item) => {
    if (item.status === "LIVE" || item.status === "SETTLING") return true;
    if (item.status === "OPEN" && now !== null) {
      const startMs = item.start_at ? Date.parse(item.start_at) : NaN;
      const regStartMs = item.reg_start_at ? Date.parse(item.reg_start_at) : NaN;
      const regEndMs = item.reg_end_at ? Date.parse(item.reg_end_at) : NaN;
      return (
        (Number.isFinite(startMs) && startMs - now <= 300000) ||
        (Number.isFinite(regStartMs) && Math.abs(regStartMs - now) <= 300000) ||
        (Number.isFinite(regEndMs) && Math.abs(regEndMs - now) <= 300000)
      );
    }
    return false;
  });

  useEffect(() => {
    if (!hasActiveTournament) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      fetchList({ background: true });
    }, 15000);
    const handleVisibility = () => {
      if (!document.hidden) {
        fetchList({ background: true });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [hasActiveTournament, fetchList]);

  const getCount = (key) => {
    if (!statusCounts) return undefined;
    const lower = key.toLowerCase();
    if (typeof statusCounts[key] === "number") return statusCounts[key];
    if (typeof statusCounts[lower] === "number") return statusCounts[lower];
    return undefined;
  };

  const filterItems = filters
    .filter(
      (item) =>
        !item.onlyWhenPresent ||
        (getCount(item.value) || 0) > 0 ||
        rows.some((r) => r.status === item.value) ||
        filter === item.value
    )
    .map((item) => ({
      ...item,
      count: item.value === "ALL" ? getCount("ALL") : getCount(item.value),
    }));

  const isFiltered = filter !== "ALL" || debouncedQuery.trim() !== "";

  const columns = [
    {
      key: "title",
      label: "Title",
      render: (item) => (
        <Link className={styles.rowTitleLink} href={`${arenaPath}/${item.id}`}>
          {item.title}
        </Link>
      ),
    },
    {
      key: "status",
      label: "Status",
      nowrap: true,
      render: (item) => <StatusBadge tournament={item} now={now} />,
    },
    {
      key: "starts",
      label: "Starts",
      nowrap: true,
      render: (item) => formatDate(item.start_at),
    },
    {
      key: "ends",
      label: "Ends",
      nowrap: true,
      render: (item) => formatDate(item.end_at),
    },
    {
      key: "joined",
      label: "Joined",
      align: "right",
      nowrap: true,
      render: (item) =>
        item.status === "DRAFT" ? "—" : item.entries_count ?? item.joined_count ?? 0,
    },
    {
      key: "entry",
      label: "Entry",
      align: "right",
      nowrap: true,
      render: (item) => money(item.entry_fee),
    },
    {
      key: "prizes",
      label: "Prizes",
      align: "right",
      nowrap: true,
      render: (item) => <strong>{money(prizeTotal(item.prizes))}</strong>,
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      nowrap: true,
      render: (item) => (
        <div className={styles.actionsEnd}>
          <Link
            className={styles.secondary}
            href={`${arenaPath}/${item.id}`}
            aria-label={`Open ${item.title}`}
          >
            Open <ChevronRight size={15} aria-hidden="true" />
          </Link>
          {["DRAFT", "OPEN", "LIVE"].includes(item.status) && (
            <Link
              className={styles.secondary}
              href={`${arenaPath}/${item.id}/edit`}
              aria-label={`Edit ${item.title}`}
            >
              Edit
            </Link>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeading
        icon={Trophy}
        title="Tournaments"
        subtitle="Create, schedule, and manage trading competitions."
        actions={
          <>
            <ReconnectingPill visible={reconnecting} />
            <Link className={styles.primary} href={`${arenaPath}/new`}>
              <Plus size={17} aria-hidden="true" /> Create tournament
            </Link>
          </>
        }
      />
      <section className={styles.tablePanel} aria-label="Tournament list">
        <div className={styles.toolbar}>
          <Filters
            label="Tournament status"
            items={filterItems}
            value={filter}
            onChange={(next) => {
              setFilter(next);
              setPage(1);
            }}
            hideZeroCount
          />
          <div className={styles.toolbarSearch}>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search tournaments…"
              aria-label="Search tournaments"
              value={query}
              onChange={(event) => {
                const value = event.target.value;
                setQuery(value);
                applySearch(value);
              }}
            />
            {query && (
              <button
                type="button"
                className={styles.clearSearch}
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  applySearch.cancel?.();
                  setDebouncedQuery("");
                  setPage(1);
                }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        {loading ? (
          <TableSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => fetchList()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={rows}
              label="Tournaments"
              empty={
                isFiltered
                  ? "No tournaments match your current filter."
                  : "No tournaments created yet."
              }
              emptyAction={
                isFiltered ? (
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => {
                      setFilter("ALL");
                      setQuery("");
                      applySearch.cancel?.();
                      setDebouncedQuery("");
                      setPage(1);
                    }}
                  >
                    Show all tournaments
                  </button>
                ) : (
                  <Link className={styles.primary} href={`${arenaPath}/new`}>
                    <Plus size={16} aria-hidden="true" /> Create tournament
                  </Link>
                )
              }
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
    </>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Coins,
  Pencil,
  Plus,
  Search,
  Trophy,
  Users,
  X,
} from "lucide-react";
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
  getErrorMessage,
  money,
  prizeTotal,
} from "./model";
import styles from "./arena.module.scss";

const filters = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Draft", dot: "neutral" },
  { value: "OPEN", label: "Open", dot: "violet" },
  { value: "LIVE", label: "Live", dot: "amber" },
  { value: "SETTLING", label: "Calculating results", dot: "warning", onlyWhenPresent: true },
  { value: "COMPLETED", label: "Completed", dot: "emerald" },
  { value: "CANCELLED", label: "Cancelled", dot: "danger" },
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

const listDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const listTimeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

function formatStackedDate(iso) {
  if (!iso) return { date: "—", time: null };
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return { date: "—", time: null };
  return {
    date: listDateFormatter.format(parsed),
    time: listTimeFormatter.format(parsed),
  };
}

function formatShare(count, total) {
  if (
    count === null ||
    count === undefined ||
    total === null ||
    total === undefined ||
    !Number.isFinite(Number(count)) ||
    !Number.isFinite(Number(total)) ||
    Number(total) <= 0
  ) {
    return "—";
  }
  const pct = (Number(count) / Number(total)) * 100;
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
}

function getTournamentTone(status) {
  return (
    {
      OPEN: "violet",
      LIVE: "amber",
      SETTLING: "amber",
      COMPLETED: "emerald",
      CANCELLED: "danger",
      DRAFT: "neutral",
    }[status] || "blue"
  );
}

export default function Tournaments() {
  const { subscribe } = useArena();
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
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
        if (parsed.stats && typeof parsed.stats === "object") {
          setStats(parsed.stats);
        }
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

  const readStat = (key) => {
    if (stats && typeof stats[key] === "number" && Number.isFinite(stats[key])) {
      return stats[key];
    }
    return null;
  };

  const getCount = (key) => {
    const statKeyMap = {
      ALL: "total",
      DRAFT: "draft",
      OPEN: "upcoming",
      LIVE: "live",
      SETTLING: "settling",
      COMPLETED: "completed",
      CANCELLED: "cancelled",
    };
    const statVal = statKeyMap[key] ? readStat(statKeyMap[key]) : null;
    if (statVal !== null) return statVal;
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
      count: getCount(item.value),
    }));

  const statTotal = readStat("total");
  const statDraft = readStat("draft");
  const statUpcoming = readStat("upcoming");
  const statLive = readStat("live");
  const statSettling = readStat("settling");
  const statCompleted = readStat("completed");
  const statCancelled = readStat("cancelled");
  const statPrizePool = readStat("total_prize_pool");

  const totalMetaParts = [];
  if (statDraft !== null) totalMetaParts.push(`${statDraft} draft`);
  if (statCancelled !== null) totalMetaParts.push(`${statCancelled} cancelled`);

  const kpiCards = [
    {
      key: "total",
      label: "Total Tournaments",
      value: statTotal !== null ? statTotal : "—",
      meta: totalMetaParts.length ? totalMetaParts.join(" · ") : "All time",
      tone: "blue",
      Icon: Trophy,
    },
    {
      key: "completed",
      label: "Completed",
      value: statCompleted !== null ? statCompleted : "—",
      meta: formatShare(statCompleted, statTotal),
      tone: "emerald",
      Icon: CheckCircle2,
    },
    {
      key: "live",
      label: "Live",
      value: statLive !== null ? statLive : "—",
      meta:
        statSettling !== null && statSettling > 0
          ? `${formatShare(statLive, statTotal)} · ${statSettling} settling`
          : formatShare(statLive, statTotal),
      tone: "amber",
      Icon: Activity,
    },
    {
      key: "upcoming",
      label: "Upcoming",
      value: statUpcoming !== null ? statUpcoming : "—",
      meta: formatShare(statUpcoming, statTotal),
      tone: "violet",
      Icon: CalendarClock,
    },
    {
      key: "prize_pool",
      label: "Total Prize Pool",
      value: statPrizePool !== null ? money(statPrizePool) : "—",
      meta: "All time",
      tone: "teal",
      Icon: Coins,
    },
  ];

  const isFiltered = filter !== "ALL" || debouncedQuery.trim() !== "";

  const columns = [
    {
      key: "title",
      label: "Tournament",
      className: styles.tournamentTitleCol,
      render: (item) => {
        const tone = getTournamentTone(item.status);
        const desc = typeof item.description === "string" ? item.description.trim() : "";
        return (
          <div className={styles.tournamentIdentity}>
            <span className={styles.tournamentRowIcon} data-tone={tone} aria-hidden="true">
              <Trophy size={15} />
            </span>
            <div className={styles.tournamentIdentityText}>
              <Link className={styles.rowTitleLink} href={`${arenaPath}/${item.id}`}>
                {item.title}
              </Link>
              {desc && (
                <small className={styles.tournamentDesc} title={desc}>
                  {desc}
                </small>
              )}
            </div>
          </div>
        );
      },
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
      render: (item) => {
        const { date, time } = formatStackedDate(item.start_at);
        return (
          <div className={styles.stackedDate}>
            <span>{date}</span>
            {time && <small>{time}</small>}
          </div>
        );
      },
    },
    {
      key: "ends",
      label: "Ends",
      nowrap: true,
      render: (item) => {
        const { date, time } = formatStackedDate(item.end_at);
        return (
          <div className={styles.stackedDate}>
            <span>{date}</span>
            {time && <small>{time}</small>}
          </div>
        );
      },
    },
    {
      key: "joined",
      label: "Joined",
      align: "right",
      nowrap: true,
      render: (item) =>
        item.status === "DRAFT" ? (
          <span className={styles.muted}>—</span>
        ) : (
          <span className={styles.joinedCount}>
            <Users size={13} aria-hidden="true" />
            {item.entries_count ?? item.joined_count ?? 0}
          </span>
        ),
    },
    {
      key: "entry",
      label: "Entry",
      align: "right",
      nowrap: true,
      render: (item) => {
        const fee = Number(item.entry_fee ?? 0);
        return (
          <span className={fee === 0 ? styles.muted : undefined}>
            {money(item.entry_fee)}
          </span>
        );
      },
    },
    {
      key: "prizes",
      label: "Prizes",
      align: "right",
      nowrap: true,
      render: (item) => (
        <strong className={styles.prizeAmountCell}>{money(prizeTotal(item.prizes))}</strong>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      align: "right",
      nowrap: true,
      render: (item) => (
        <div className={styles.actionsEnd}>
          <Link
            className={styles.viewBtn}
            href={`${arenaPath}/${item.id}`}
            aria-label={`View ${item.title}`}
          >
            View
          </Link>
          {["DRAFT", "OPEN", "LIVE"].includes(item.status) && (
            <Link
              className={styles.iconButton}
              href={`${arenaPath}/${item.id}/edit`}
              aria-label={`Edit ${item.title}`}
              title="Edit tournament"
            >
              <Pencil size={14} aria-hidden="true" />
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

      <section className={styles.listStats} aria-label="Tournament summary statistics">
        {kpiCards.map(({ key, label, value, meta, tone, Icon }) => (
          <article key={key} className={styles.listStatCard} data-tone={tone}>
            <div className={styles.listStatBody}>
              <span className={styles.listStatLabel}>{label}</span>
              <strong className={styles.listStatValue}>{value}</strong>
              <small className={styles.listStatMeta}>{meta}</small>
            </div>
            <span className={styles.listStatIcon} aria-hidden="true">
              <Icon size={20} />
            </span>
          </article>
        ))}
      </section>

      <section className={`${styles.tablePanel} ${styles.listTablePanel}`} aria-label="Tournament list">
        <div className={styles.listToolbar}>
          <Filters
            label="Tournament status"
            items={filterItems}
            value={filter}
            onChange={(next) => {
              setFilter(next);
              setPage(1);
            }}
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

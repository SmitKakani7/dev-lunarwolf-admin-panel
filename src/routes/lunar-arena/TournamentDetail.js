"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpDown,
  CircleDollarSign,
  Coins,
  Download,
  Info,
  Loader2,
  Lock,
  MoreHorizontal,
  Pause,
  Pencil,
  Pin,
  Play,
  Save,
  Search,
  Send,
  ShieldAlert,
  Square,
  Trophy,
  Unlock,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  addScoreBonus,
  cancelTournament,
  disqualifyEntry,
  distributePrizes,
  endAndSettleNow,
  exportTournamentEntriesCsv,
  getEntryTrades,
  getPinnedUsers,
  getTournamentAuditLog,
  getTournamentById,
  getTournamentEntries,
  getTournamentSummary,
  pauseRegistration,
  publishTournament,
  resumeRegistration,
  setAutoDistribute,
  setAutoSchedule,
  setEntryTradingLock,
  startTournamentNow,
  updatePinnedUsers,
} from "@/api/tournaments";
import { useHasPermission } from "@/hooks/useHasPermission";
import debounce from "@/utils/debounce";
import { useArena } from "./ArenaLayout";
import PinnedEmailsInput from "./PinnedEmailsInput";
import {
  BackLink,
  ConfirmDialog,
  DataTable,
  ErrorState,
  Field,
  Filters,
  PageHeading,
  PaginationBar,
  ReconnectingPill,
  ServerCountdown,
  StatusBadge,
  TableSkeleton,
  useClock,
} from "./components";
import {
  arenaPath,
  computeServerOffset,
  entryLabels,
  extractListData,
  formatAuditAction,
  formatAuditDetails,
  formatDate,
  formatPnlPercent,
  formatSignedMoney,
  formatTradingDay,
  getErrorMessage,
  isAdminSelectedMode,
  money,
  ordinal,
  placementSourceLabel,
  prizeTotal,
  tradingStateLabels,
  validateBonusAmount,
  validatePinEmailsClient,
} from "./model";
import styles from "./arena.module.scss";

const tabs = [
  { value: "accounts", label: "Accounts" },
  { value: "settings", label: "Settings" },
  { value: "history", label: "History" },
];

const accountFilters = [
  ["ALL", "All statuses"],
  ["PROVISIONING", "Creating account"],
  ["ACTIVE", "Active"],
  ["BLOCKING", "Closing trades"],
  ["BLOCKED", "Blocked"],
  ["DISQUALIFIED", "Disqualified"],
  ["CANCELLED", "Cancelled"],
  ["FAILED", "Failed"],
];

const tradingStateFilters = [
  ["ALL", "All trading states"],
  ["ON", "Trading ON"],
  ["TURNING_ON", "Turning ON"],
  ["OFF", "Trading OFF"],
];

const lockFilters = [
  ["ALL", "All hold states"],
  ["true", "On hold only"],
  ["false", "Not on hold"],
];

const DETAIL_REFRESH_EVENTS = new Set([
  "tournament_started",
  "tournament_ended_early",
  "tournament_completed",
  "tournament_cancelled",
  "entry_confirmed",
  "entry_failed",
  "entry_refunded",
  "account_blocked",
  "account_unblocked",
  "unblock_failed",
  "trading_locked",
  "trading_unlocked",
]);

function readNum(obj, keys, fallback = null) {
  if (!obj) return fallback;
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null && Number.isFinite(Number(obj[key]))) {
      return Number(obj[key]);
    }
  }
  return fallback;
}

function AuditLogTable({ items, empty = "No activity has been recorded." }) {
  return (
    <DataTable
      label="Audit history"
      rows={items}
      rowKey={(item, idx) => item.id || `${item.created_at || "log"}-${idx}`}
      empty={empty}
      columns={[
        {
          key: "time",
          label: "Time",
          nowrap: true,
          render: (item) => formatDate(item.created_at || item.time || item.timestamp),
        },
        {
          key: "by",
          label: "Who",
          nowrap: true,
          render: (item) =>
            item.actor_name || item.actor || (item.actor_id ? String(item.actor_id).slice(0, 8) : "System"),
        },
        {
          key: "action",
          label: "Action",
          nowrap: true,
          render: (item) => (
            <strong>{formatAuditAction(item.action || item.event, item.details)}</strong>
          ),
        },
        {
          key: "details",
          label: "Details",
          render: (item) =>
            formatAuditDetails(item.details || item.reason || item.message, item.action || item.event),
        },
      ]}
    />
  );
}

function EntryHistoryDialog({ tournamentId, entry, returnFocus, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getTournamentAuditLog(tournamentId, {
        entry_id: entry.id,
        page: 1,
        limit: 50,
      });
      setItems(extractListData(data).items);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load account history."));
    } finally {
      setLoading(false);
    }
  }, [tournamentId, entry.id]);

  useEffect(() => {
    load();
  }, [load]);

  const displayName = entry.name || entry.trader || "Trader";

  return (
    <ConfirmDialog
      title={`History for ${displayName}`}
      description={entry.email || "Activity recorded for this tournament account."}
      returnFocus={returnFocus}
      onClose={onClose}
      wide
    >
      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorState title="Couldn't load history" message={error} onRetry={load} />
      ) : (
        <AuditLogTable
          items={items}
          empty="No activity has been recorded for this account."
        />
      )}
    </ConfirmDialog>
  );
}

function EntryTradesDialog({ tournamentId, entry, returnFocus, onClose }) {
  const [tradeStatus, setTradeStatus] = useState("ALL");
  const [selectedLogin, setSelectedLogin] = useState(entry.login || "");
  const [logins, setLogins] = useState(entry.login ? [entry.login] : []);
  const [page, setPage] = useState(1);
  const pageSize = 50;

  const [trades, setTrades] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadTrades = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEntryTrades(tournamentId, entry.id, {
        status: tradeStatus,
        ...(selectedLogin ? { login: selectedLogin } : {}),
        page,
        page_size: pageSize,
      });
      setTrades(Array.isArray(data?.trades) ? data.trades : []);
      setTotalCount(typeof data?.total_count === "number" ? data.total_count : 0);
      if (Array.isArray(data?.logins) && data.logins.length > 0) {
        setLogins(data.logins);
      }
      if (data?.login && !selectedLogin) {
        setSelectedLogin(String(data.login));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load trades."));
    } finally {
      setLoading(false);
    }
  }, [tournamentId, entry.id, tradeStatus, selectedLogin, page]);

  useEffect(() => {
    loadTrades();
  }, [loadTrades]);

  return (
    <ConfirmDialog
      title={`Trades — ${entry.name || entry.trader || "Trader"}`}
      description={
        selectedLogin
          ? `MT5 account ${selectedLogin}${logins.length > 1 ? ` (${logins.length} total accounts)` : ""}`
          : entry.email || "MT5 trade history"
      }
      returnFocus={returnFocus}
      onClose={onClose}
      wide
    >
      <div className={styles.tradesToolbar}>
        <select
          aria-label="Trade status"
          value={tradeStatus}
          onChange={(e) => {
            setTradeStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="ALL">All trades</option>
          <option value="OPEN">Open</option>
          <option value="CLOSED">Closed</option>
        </select>
        {logins.length > 1 && (
          <select
            aria-label="Select MT5 account login"
            value={selectedLogin}
            onChange={(e) => {
              setSelectedLogin(e.target.value);
              setPage(1);
            }}
          >
            {logins.map((login) => (
              <option key={login} value={login}>
                Account {login}
              </option>
            ))}
          </select>
        )}
        {!loading && !error && (
          <span className={styles.muted} style={{ marginLeft: "auto", fontSize: 12.5 }}>
            {totalCount} {totalCount === 1 ? "trade" : "trades"}
          </span>
        )}
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState title="Couldn't load trades" message={error} onRetry={loadTrades} />
      ) : (
        <>
          <DataTable
            label="Account trades"
            rows={trades}
            rowKey={(t, idx) => t.position_id || `${t.symbol}-${idx}`}
            empty="No trades found for this account."
            columns={[
              {
                key: "symbol",
                label: "Symbol",
                nowrap: true,
                render: (t) => (
                  <>
                    <strong>{t.symbol}</strong>
                    <small className={styles.cellSub}>
                      {t.side} · {t.volume}
                    </small>
                  </>
                ),
              },
              {
                key: "status",
                label: "Status",
                nowrap: true,
                render: (t) => (
                  <span className={styles.tradingStateTag} data-state={t.status === "OPEN" ? "ON" : undefined}>
                    {t.status}
                  </span>
                ),
              },
              {
                key: "open",
                label: "Opened",
                nowrap: true,
                render: (t) => (
                  <>
                    <span className={styles.mono}>{t.open_price ?? "—"}</span>
                    <small className={styles.cellSub}>{formatDate(t.open_time)}</small>
                  </>
                ),
              },
              {
                key: "close",
                label: "Closed / Current",
                nowrap: true,
                render: (t) => (
                  <>
                    <span className={styles.mono}>
                      {t.close_price ?? t.current_price ?? "—"}
                    </span>
                    <small className={styles.cellSub}>
                      {t.close_time ? formatDate(t.close_time) : t.close_reason || "Open"}
                    </small>
                  </>
                ),
              },
              {
                key: "net_profit",
                label: "Net profit",
                align: "right",
                nowrap: true,
                render: (t) => {
                  const val = t.net_profit ?? t.profit;
                  if (val === null || val === undefined) return "—";
                  const num = Number(val);
                  if (!Number.isFinite(num)) return "—";
                  return (
                    <span className={num < 0 ? styles.loss : styles.profit}>
                      {num < 0 ? "−" : "+"}
                      {money(Math.abs(num), true)}
                    </span>
                  );
                },
              },
            ]}
          />
          <PaginationBar
            page={page}
            limit={pageSize}
            total={totalCount}
            onPageChange={setPage}
          />
        </>
      )}
    </ConfirmDialog>
  );
}

function EntriesTab({
  tournament,
  rows,
  total,
  loading,
  error,
  page,
  limit,
  query,
  statusFilter,
  tradingStateFilter,
  lockedFilter,
  sortBy,
  sortDir,
  exporting,
  onQueryChange,
  onStatusChange,
  onTradingStateChange,
  onLockedChange,
  onSortChange,
  onExportCsv,
  onPageChange,
  onLimitChange,
  onClearFilters,
  onRetry,
  onAction,
  canAdjustScore = false,
  onTogglePin,
  pinBusyId = null,
  onAddBonus,
  bonusBusyId = null,
  officialList = null,
}) {
  const [menu, setMenu] = useState(null);
  const canDisqualify = ["OPEN", "LIVE", "SETTLING"].includes(tournament.status);
  const canToggleLock = ["OPEN", "LIVE"].includes(tournament.status);
  const isSelectedMode = isAdminSelectedMode(tournament);
  const isDraft = tournament.status === "DRAFT";
  const isCompleted = tournament.status === "COMPLETED";
  const officialPlaceByUserId = useMemo(() => {
    const map = new Map();
    if (Array.isArray(officialList)) {
      for (const row of officialList) {
        if (row?.user_id && row.position !== null && row.position !== undefined) {
          map.set(row.user_id, row.position);
        }
      }
    }
    return map;
  }, [officialList]);
  const bonusEnabled = Boolean(tournament.score_bonus_enabled);
  const hasSettlementField = rows.some(
    (entry) => entry.settlement_adjustment !== null && entry.settlement_adjustment !== undefined
  );
  const showSettlementAdjustmentCol = isSelectedMode && hasSettlementField;
  const showRankingScoreCol = bonusEnabled || showSettlementAdjustmentCol;
  const hasPinnedRows = rows.some((entry) => Boolean(entry.is_pinned));
  let lastPinnedIndex = -1;
  rows.forEach((entry, idx) => {
    if (entry.is_pinned) lastPinnedIndex = idx;
  });
  const hasFilters =
    query.trim() !== "" ||
    statusFilter !== "ALL" ||
    tradingStateFilter !== "ALL" ||
    lockedFilter !== "ALL";

  useEffect(() => {
    if (!menu) return undefined;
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

  function sortHeader(label, key) {
    const active = sortBy === key;
    return (
      <button
        type="button"
        className={styles.sortButton}
        onClick={() => onSortChange(key)}
        aria-label={`Sort by ${label}`}
      >
        {label}
        <ArrowUpDown
          size={12}
          aria-hidden="true"
          style={{ opacity: active ? 1 : 0.4 }}
        />
        {active && <span className={styles.srOnly}>({sortDir})</span>}
      </button>
    );
  }

  return (
    <>
      <div className={styles.accountFilters}>
        <label className={styles.searchLabel}>
          <span>Search accounts</span>
          <div className={styles.searchBox}>
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              placeholder="Name, email or full MT5 login"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </div>
        </label>
        <label>
          <span>Status</span>
          <select value={statusFilter} onChange={(event) => onStatusChange(event.target.value)}>
            {accountFilters.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Trading state</span>
          <select
            value={tradingStateFilter}
            onChange={(event) => onTradingStateChange(event.target.value)}
          >
            {tradingStateFilters.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Hold</span>
          <select value={lockedFilter} onChange={(event) => onLockedChange(event.target.value)}>
            {lockFilters.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.actions} style={{ marginLeft: "auto" }}>
          {!loading && !error && (
            <span className={styles.resultMeta} style={{ marginLeft: 0, paddingTop: 0 }}>
              {rows.length} of {total}
            </span>
          )}
          <button
            type="button"
            className={styles.secondary}
            disabled={exporting || loading || total === 0}
            title={total === 0 ? "No accounts to export" : undefined}
            onClick={onExportCsv}
          >
            {exporting ? (
              <Loader2 size={14} className={styles.spinner} aria-hidden="true" />
            ) : (
              <Download size={14} aria-hidden="true" />
            )}
            Export CSV
          </button>
        </div>
      </div>
      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <>
          {(hasPinnedRows || (isSelectedMode && officialPlaceByUserId.size > 0)) && (
            <div className={styles.pinNote} role="note">
              <Pin size={14} aria-hidden="true" />
              <span>
                {isSelectedMode
                  ? "Pinned users are shown first. Official selected-place tags follow the published list. Rank is always the rank by profit."
                  : "Pinned users are shown first. Rank is always the official rank."}
              </span>
            </div>
          )}
          <DataTable
            label="Tournament accounts"
            rows={rows}
            rowClassName={(entry, idx) => {
              if (!entry.is_pinned) return undefined;
              return idx === lastPinnedIndex
                ? `${styles.pinnedRow} ${styles.lastPinnedRow}`
                : styles.pinnedRow;
            }}
            empty="No accounts match these filters."
            emptyAction={
              hasFilters && (
                <button type="button" className={styles.secondary} onClick={onClearFilters}>
                  Clear filters
                </button>
              )
            }
            columns={[
              ...(isSelectedMode
                ? [
                    {
                      key: "prize_position",
                      label: isCompleted ? sortHeader("Place", "prize_position") : "Place",
                      align: "right",
                      nowrap: true,
                      render: (entry) =>
                        entry.prize_position !== null && entry.prize_position !== undefined
                          ? ordinal(entry.prize_position)
                          : "—",
                    },
                    {
                      key: "placement_source",
                      label: "Placed by",
                      nowrap: true,
                      render: (entry) => {
                        if (!entry.placement_source) return "—";
                        const isSel = entry.placement_source === "ADMIN_SELECTED";
                        return (
                          <span
                            className={
                              isSel
                                ? styles.placementBadgeSelected
                                : styles.placementBadgeRanking
                            }
                          >
                            {placementSourceLabel(entry.placement_source)}
                          </span>
                        );
                      },
                    },
                    {
                      key: "prize",
                      label: "Prize",
                      align: "right",
                      nowrap: true,
                      render: (entry) => money(entry.prize, true),
                    },
                  ]
                : []),
              {
                key: "rank",
                label: sortHeader("Rank", "rank"),
                align: "right",
                nowrap: true,
                render: (entry) => (entry.rank ? `#${entry.rank}` : "—"),
              },
              {
                key: "trader",
                label: "Trader",
                className: styles.traderCol,
                render: (entry) => {
                  const name = entry.name || entry.trader || "Trader";
                  const officialPlace =
                    isSelectedMode && entry.user_id
                      ? officialPlaceByUserId.get(entry.user_id) ?? null
                      : null;
                  return (
                    <div className={styles.traderCell}>
                      <div className={styles.traderNameRow}>
                        <strong>{name}</strong>
                        {entry.trading_locked && (
                          <span
                            className={styles.holdBadge}
                            title={entry.trading_lock_reason || "Account is on hold"}
                          >
                            <Lock size={10} aria-hidden="true" /> Hold
                          </span>
                        )}
                        {officialPlace !== null && (
                          <span
                            className={styles.selectedPlaceTag}
                            title={`Selected for ${ordinal(officialPlace)} place`}
                          >
                            Selected for {ordinal(officialPlace)} place
                          </span>
                        )}
                      </div>
                      {(entry.email || entry.is_pinned) && (
                        <div className={styles.traderSubRow}>
                          {entry.email && <span>{entry.email}</span>}
                          {entry.email && entry.is_pinned && (
                            <span className={styles.metaDot} aria-hidden="true">
                              ·
                            </span>
                          )}
                          {entry.is_pinned && (
                            <span
                              className={styles.pinInline}
                              title={`Pinned #${entry.pin_order ?? ""}`}
                            >
                              <Pin size={10} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                },
              },
              {
                key: "login",
                label: "MT5 login",
                nowrap: true,
                render: (entry) =>
                  entry.login ? <span className={styles.mono}>{entry.login}</span> : "—",
              },
              {
                key: "trading_state",
                label: sortHeader("Trading", "trading_state"),
                nowrap: true,
                render: (entry) => {
                  const st = entry.trading_state;
                  if (!st) return "—";
                  return (
                    <span className={styles.tradingStateTag} data-state={st}>
                      {tradingStateLabels[st] || st}
                    </span>
                  );
                },
              },
              {
                key: "equity",
                label: sortHeader("Equity", "equity"),
                align: "right",
                nowrap: true,
                render: (entry) => money(entry.equity, true),
              },
              {
                key: "pnl",
                label: sortHeader(showRankingScoreCol ? "Trading P&L" : "Profit / loss", "pnl"),
                align: "right",
                nowrap: true,
                render: (entry) => {
                  if (entry.pnl === null || entry.pnl === undefined) return "—";
                  const num = Number(entry.pnl);
                  if (!Number.isFinite(num)) return "—";
                  const pctText = formatPnlPercent(entry.pnl_percent);
                  const toneClass =
                    num < 0 ? styles.loss : num > 0 ? styles.profit : styles.muted;
                  const amountText =
                    num === 0
                      ? money(0, true)
                      : `${num < 0 ? "−" : "+"}${money(Math.abs(num), true)}`;
                  return (
                    <span className={toneClass}>
                      {amountText}
                      {pctText !== null && ` (${pctText})`}
                    </span>
                  );
                },
              },
              ...(bonusEnabled
                ? [
                    {
                      key: "score_bonus",
                      label: sortHeader("Score bonus", "score_bonus"),
                      align: "right",
                      nowrap: true,
                      render: (entry) => {
                        if (entry.score_bonus === null || entry.score_bonus === undefined) return "—";
                        const val = Number(entry.score_bonus);
                        if (!Number.isFinite(val) || val <= 0) return "—";
                        return (
                          <span
                            className={styles.bonusAppliedChip}
                            aria-label={`+${money(val, true)} applied`}
                          >
                            +{money(val, true)}
                          </span>
                        );
                      },
                    },
                  ]
                : []),
              ...(showSettlementAdjustmentCol
                ? [
                    {
                      key: "settlement_adjustment",
                      label: "Settlement adjustment",
                      align: "right",
                      nowrap: true,
                      render: (entry) => {
                        if (
                          entry.settlement_adjustment === null ||
                          entry.settlement_adjustment === undefined
                        ) {
                          return "—";
                        }
                        const val = Number(entry.settlement_adjustment);
                        if (!Number.isFinite(val) || val <= 0) return "—";
                        return (
                          <span
                            className={styles.settlementAdjChip}
                            title="Settlement score adjustment"
                            aria-label={`+${money(val, true)} settlement adjustment`}
                          >
                            +{money(val, true)}
                          </span>
                        );
                      },
                    },
                  ]
                : []),
              ...(showRankingScoreCol
                ? [
                    {
                      key: "ranking_score",
                      label: sortHeader("Ranking score", "ranking_score"),
                      align: "right",
                      nowrap: true,
                      render: (entry) => {
                        if (entry.ranking_score === null || entry.ranking_score === undefined) {
                          return "—";
                        }
                        return <strong>{money(entry.ranking_score, true)}</strong>;
                      },
                    },
                  ]
                : []),
              {
                key: "status",
                label: "Status",
                nowrap: true,
                render: (entry) => <StatusBadge status={entry.status} />,
              },
              {
                key: "pin_and_bonus",
                label: canAdjustScore ? "Pin & Bonus" : "Pin",
                nowrap: true,
                render: (entry) => {
                  const applied = Number(entry.score_bonus ?? 0);
                  const isPinned = Boolean(entry.is_pinned);
                  const isPinBusy = pinBusyId === entry.id;
                  const canPin = Boolean(entry.email) && !isPinBusy;
                  const pinAsDraftSelection = isSelectedMode && isDraft && !Array.isArray(officialList);
                  const bonusDisabledReason = !bonusEnabled
                    ? "Score bonus is not enabled for this tournament."
                    : tournament.status !== "LIVE"
                      ? "Available only while the tournament is live."
                      : entry.status !== "ACTIVE"
                        ? "Only active accounts with known equity can receive a bonus."
                        : entry.equity === null || entry.equity === undefined
                          ? "Equity is not available yet."
                          : "This account is not eligible for a score bonus right now.";

                  return (
                    <div className={styles.inlineQuickActions}>
                      <button
                        type="button"
                        className={styles.pinBtn}
                        data-pinned={isPinned ? "true" : undefined}
                        disabled={!canPin}
                        title={
                          !entry.email
                            ? "User email is unavailable."
                            : isPinned
                              ? `${pinAsDraftSelection ? "Remove selection" : "Unpin user"} (#${entry.pin_order ?? ""})`
                              : pinAsDraftSelection
                                ? "Select user"
                                : "Pin user to top"
                        }
                        aria-label={
                          isPinned
                            ? `Unpin ${entry.name || entry.email}`
                            : `Pin ${entry.name || entry.email}`
                        }
                        onClick={() => onTogglePin?.(entry)}
                      >
                        {isPinBusy ? (
                          <Loader2 size={13} className={styles.spinner} aria-hidden="true" />
                        ) : (
                          <Pin size={13} aria-hidden="true" />
                        )}
                      </button>

                      {canAdjustScore && (
                        <>
                          {!bonusEnabled && applied > 0 && (
                            <span
                              className={styles.bonusAppliedChip}
                              aria-label={`+${money(applied, true)} applied`}
                            >
                              +{money(applied, true)}
                            </span>
                          )}
                          <button
                            type="button"
                            className={styles.bonusBtn}
                            disabled={!entry.can_add_score_bonus || bonusBusyId === entry.id}
                            title={entry.can_add_score_bonus ? "Add score bonus" : bonusDisabledReason}
                            onClick={(event) => {
                              if (entry.can_add_score_bonus) {
                                onAddBonus?.(entry, event.currentTarget);
                              }
                            }}
                          >
                            {bonusBusyId === entry.id && (
                              <Loader2 size={12} className={styles.spinner} aria-hidden="true" />
                            )}
                            + Bonus
                          </button>
                        </>
                      )}
                    </div>
                  );
                },
              },
              {
                key: "unblocks",
                label: "Unblocks",
                align: "right",
                nowrap: true,
                render: (entry) =>
                  `${entry.unblocks_used ?? 0} of ${tournament.max_unblocks ?? 0}`,
              },
              {
                key: "actions",
                label: "Actions",
                align: "right",
                nowrap: true,
                render: (entry) => {
                  const canViewTrades = Boolean(entry.login);
                  const lockable =
                    canToggleLock && ["ACTIVE", "BLOCKING", "BLOCKED"].includes(entry.status);
                  const disqualifiable =
                    canDisqualify &&
                    ["ACTIVE", "BLOCKING", "BLOCKED"].includes(entry.status);
                  return (
                    <div className={styles.rowActions} data-row-menu>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Actions for ${entry.name || entry.trader || "account"}`}
                        aria-expanded={menu === entry.id}
                        onClick={() => setMenu(menu === entry.id ? null : entry.id)}
                      >
                        <MoreHorizontal size={19} />
                      </button>
                      {menu === entry.id && (
                        <div className={styles.actionMenu} role="menu">
                          {canViewTrades && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={(event) => {
                                const trigger = event.currentTarget.parentElement.previousElementSibling;
                                onAction("trades", entry, trigger);
                                setMenu(null);
                              }}
                            >
                              View trades
                            </button>
                          )}
                          <button
                            type="button"
                            role="menuitem"
                            onClick={(event) => {
                              const trigger = event.currentTarget.parentElement.previousElementSibling;
                              onAction("history", entry, trigger);
                              setMenu(null);
                            }}
                          >
                            View history
                          </button>
                          {lockable && (
                            <button
                              type="button"
                              role="menuitem"
                              onClick={(event) => {
                                const trigger = event.currentTarget.parentElement.previousElementSibling;
                                onAction(entry.trading_locked ? "unlock" : "lock", entry, trigger);
                                setMenu(null);
                              }}
                            >
                              {entry.trading_locked ? "Remove hold" : "Put on hold"}
                            </button>
                          )}
                          {disqualifiable && (
                            <button
                              type="button"
                              role="menuitem"
                              className={styles.loss}
                              onClick={(event) => {
                                const trigger = event.currentTarget.parentElement.previousElementSibling;
                                onAction("disqualify", entry, trigger);
                                setMenu(null);
                              }}
                            >
                              Disqualify
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                },
              },
            ]}
          />
          <PaginationBar
            page={page}
            limit={limit}
            total={total}
            onPageChange={onPageChange}
            onLimitChange={onLimitChange}
          />
        </>
      )}
    </>
  );
}

function DistributePrizesDialog({ tournament, returnFocus, onClose, onSuccess }) {
  const [winners, setWinners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submitLockRef = useRef(false);

  const loadWinners = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getTournamentEntries(tournament.id, {
        sort_by: "rank",
        sort_dir: "asc",
        page: 1,
        limit: 100,
      });
      const parsed = extractListData(data);
      setWinners(
        parsed.items.filter(
          (entry) =>
            entry.prize !== null &&
            entry.prize !== undefined &&
            Number(entry.prize) > 0
        )
      );
    } catch (err) {
      setLoadError(getErrorMessage(err, "Unable to load prize breakdown."));
    } finally {
      setLoading(false);
    }
  }, [tournament.id]);

  useEffect(() => {
    loadWinners();
  }, [loadWinners]);

  const trimmedReason = reason.trim();
  const reasonInvalid =
    trimmedReason.length > 0 && (trimmedReason.length < 3 || trimmedReason.length > 500);

  async function handleConfirm() {
    if (submitLockRef.current || reasonInvalid) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await distributePrizes(tournament.id, trimmedReason || undefined);
      if (res?.paid === true) {
        toast.success("Prizes paid");
      } else {
        toast.success("Prizes approved. They are paid as soon as every account is stopped.");
      }
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err, "Unable to distribute prizes.");
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title="Pay prizes now?"
      description="Final rankings decide who gets paid. Money goes directly to winners' wallets and this action can't be undone."
      returnFocus={returnFocus}
      onClose={() => {
        if (!submitting) onClose();
      }}
      onConfirm={handleConfirm}
      confirmLabel="Confirm & pay prizes"
      submitting={submitting}
      error={submitError}
      disabled={loading || Boolean(loadError) || reasonInvalid}
      wide
    >
      {loading ? (
        <TableSkeleton rows={3} />
      ) : loadError ? (
        <ErrorState title="Couldn't load winners" message={loadError} onRetry={loadWinners} />
      ) : (
        <DataTable
          label="Prize distribution preview"
          rows={winners}
          empty="No eligible winners currently have a prize amount."
          columns={[
            {
              key: "rank",
              label: isAdminSelectedMode(tournament) ? "Place" : "Rank",
              align: "right",
              nowrap: true,
              render: (entry) => {
                if (isAdminSelectedMode(tournament)) {
                  return entry.prize_position !== null && entry.prize_position !== undefined
                    ? ordinal(entry.prize_position)
                    : entry.rank
                      ? `#${entry.rank}`
                      : "—";
                }
                return entry.rank ? `#${entry.rank}` : "—";
              },
            },
            {
              key: "trader",
              label: "Winner",
              render: (entry) => (
                <>
                  <strong>{entry.name || entry.trader || "Trader"}</strong>
                  {entry.email && <small className={styles.cellSub}>{entry.email}</small>}
                </>
              ),
            },
            {
              key: "prize",
              label: "Prize (USDT)",
              align: "right",
              nowrap: true,
              render: (entry) => <strong>{money(entry.prize, true)}</strong>,
            },
          ]}
        />
      )}
      <Field
        name="distribute-reason"
        label="Reason (optional)"
        help="Leave empty or enter 3 to 500 characters for the audit log."
        error={reasonInvalid ? "Enter 3 to 500 characters, or leave empty." : undefined}
      >
        <textarea
          id="distribute-reason"
          maxLength={500}
          disabled={submitting}
          value={reason}
          rows={2}
          placeholder="e.g. Results verified"
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
    </ConfirmDialog>
  );
}

function AddScoreBonusDialog({ tournament, entry, returnFocus, onClose, onSuccess }) {
  const defaultAmount =
    tournament?.score_bonus_amount !== null &&
    tournament?.score_bonus_amount !== undefined &&
    Number.isFinite(Number(tournament.score_bonus_amount)) &&
    Number(tournament.score_bonus_amount) > 0
      ? Number(tournament.score_bonus_amount).toFixed(2)
      : "";

  const [amountInput, setAmountInput] = useState(defaultAmount);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submitLockRef = useRef(false);
  const idempotencyRef = useRef({ key: null, amount: null });

  const makeKey = () =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const parsed = validateBonusAmount(amountInput);
  const displayName = entry?.name || entry?.trader || entry?.email || "Trader";
  const description = [
    displayName,
    entry?.email && entry.email !== displayName ? entry.email : null,
    entry?.login ? `MT5 ${entry.login}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const tradingPnlNum =
    entry?.pnl !== null && entry?.pnl !== undefined && Number.isFinite(Number(entry.pnl))
      ? Number(entry.pnl)
      : null;
  const bonusSoFarNum =
    entry?.score_bonus !== null &&
    entry?.score_bonus !== undefined &&
    Number.isFinite(Number(entry.score_bonus))
      ? Number(entry.score_bonus)
      : null;
  const rankingScoreNum =
    entry?.ranking_score !== null &&
    entry?.ranking_score !== undefined &&
    Number.isFinite(Number(entry.ranking_score))
      ? Number(entry.ranking_score)
      : null;

  async function handleConfirm() {
    if (submitLockRef.current || !parsed.valid || !entry?.id) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    if (
      !idempotencyRef.current.key ||
      (idempotencyRef.current.amount !== null && idempotencyRef.current.amount !== parsed.amount)
    ) {
      idempotencyRef.current = { key: makeKey(), amount: parsed.amount };
    } else {
      idempotencyRef.current.amount = parsed.amount;
    }

    try {
      const res = await addScoreBonus(
        tournament.id,
        entry.id,
        idempotencyRef.current.key,
        parsed.amount
      );
      const addedText =
        res?.amount !== undefined && res?.amount !== null
          ? `+${money(res.amount, true)}`
          : `+${money(parsed.amount, true)}`;
      const totalBonusText =
        res?.score_bonus !== undefined && res?.score_bonus !== null
          ? `+${money(res.score_bonus, true)}`
          : null;
      const nextScore =
        res?.ranking_score !== undefined && res?.ranking_score !== null
          ? money(res.ranking_score, true)
          : "updated";
      const nextRank = res?.rank !== undefined && res?.rank !== null ? `#${res.rank}` : "—";
      toast.success(
        totalBonusText
          ? `Score bonus ${addedText} added. ${displayName}: total ${totalBonusText}, score ${nextScore}, rank ${nextRank}.`
          : `Score bonus ${addedText} added. ${displayName}: score ${nextScore}, rank ${nextRank}.`
      );
      onSuccess?.();
    } catch (err) {
      const msg = getErrorMessage(err, "Unable to add score bonus.");
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title="Add score bonus"
      description={description}
      returnFocus={returnFocus}
      onClose={() => {
        if (!submitting) onClose();
      }}
      onConfirm={handleConfirm}
      confirmLabel={parsed.valid ? `Add +${money(parsed.amount, true)}` : "Add bonus"}
      submitting={submitting}
      error={submitError}
      disabled={!parsed.valid}
    >
      <dl className={styles.bonusDialogSummary}>
        <div className={styles.bonusDialogRow}>
          <dt>Trading P&amp;L</dt>
          <dd
            className={
              tradingPnlNum === null
                ? styles.muted
                : tradingPnlNum < 0
                  ? styles.loss
                  : tradingPnlNum > 0
                    ? styles.profit
                    : styles.muted
            }
          >
            {tradingPnlNum === null
              ? "—"
              : tradingPnlNum === 0
                ? money(0, true)
                : formatSignedMoney(tradingPnlNum, true)}
          </dd>
        </div>

        <div className={styles.bonusDialogRow}>
          <dt>Score bonus so far</dt>
          <dd>
            {bonusSoFarNum === null
              ? "—"
              : bonusSoFarNum > 0
                ? `+${money(bonusSoFarNum, true)}`
                : money(0, true)}
          </dd>
        </div>

        <div className={styles.bonusDialogRow}>
          <dt>
            <label htmlFor="score-bonus-amount">This bonus</label>
          </dt>
          <dd>
            <div
              className={styles.bonusAmountWrap}
              data-invalid={amountInput.trim() !== "" && !parsed.valid ? "true" : undefined}
            >
              <span aria-hidden="true">$</span>
              <input
                id="score-bonus-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                max="10000000"
                disabled={submitting}
                value={amountInput}
                placeholder="0.00"
                aria-invalid={amountInput.trim() !== "" && !parsed.valid ? true : undefined}
                onChange={(event) => {
                  setAmountInput(event.target.value);
                  if (submitError) setSubmitError(null);
                }}
              />
            </div>
            {amountInput.trim() !== "" && !parsed.valid && (
              <small
                className={styles.error}
                style={{ display: "block", marginTop: 4, fontSize: 11.5 }}
                role="alert"
              >
                {parsed.error}
              </small>
            )}
          </dd>
        </div>

        <div className={styles.bonusDialogRow}>
          <dt>Ranking score</dt>
          <dd className={styles.bonusEstimate}>
            {rankingScoreNum === null ? (
              "—"
            ) : parsed.valid ? (
              <>
                <span>{money(rankingScoreNum, true)}</span>
                <span aria-hidden="true">→</span>
                <strong>{money(rankingScoreNum + parsed.amount, true)}</strong>
                <small>(estimate)</small>
              </>
            ) : (
              money(rankingScoreNum, true)
            )}
          </dd>
        </div>
      </dl>

      <div className={styles.bonusWarningBox} role="note">
        <AlertTriangle size={16} aria-hidden="true" />
        <ul>
          <li>This changes the ranking and can change who wins a prize.</li>
          <li>It adds no money to the MT5 account or the wallet.</li>
          <li>Users see it inside their profit, not as a separate bonus.</li>
          <li>It can&apos;t be undone.</li>
        </ul>
      </div>
    </ConfirmDialog>
  );
}

function PinnedUsersCard({
  tournament,
  canAdjustScore,
  bonusBusyId = null,
  refreshKey = 0,
  onPinsSaved,
  onAddBonus,
  onOfficialListChange,
}) {
  const [items, setItems] = useState([]);
  const [officialList, setOfficialList] = useState(null);
  const [emails, setEmails] = useState([]);
  const [savedEmails, setSavedEmails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [chipErrors, setChipErrors] = useState({});
  const [saveError, setSaveError] = useState(null);

  const isSelectedMode = isAdminSelectedMode(tournament);
  const isCompleted = tournament.status === "COMPLETED";
  const hasOfficialList = isSelectedMode && Array.isArray(officialList);

  const loadPins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPinnedUsers(tournament.id);
      const list = Array.isArray(data?.items) ? data.items : [];
      const nextOfficial = Array.isArray(data?.official_list) ? data.official_list : null;
      setItems(list);
      setOfficialList(nextOfficial);
      onOfficialListChange?.(nextOfficial);
      const listEmails = list.map((item) => item.email).filter(Boolean);
      setEmails(listEmails);
      setSavedEmails(listEmails);
      setChipErrors({});
      setSaveError(null);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load pinned users."));
    } finally {
      setLoading(false);
    }
  }, [tournament.id, onOfficialListChange]);

  useEffect(() => {
    loadPins();
  }, [loadPins, refreshKey]);

  const hasChanges = JSON.stringify(emails) !== JSON.stringify(savedEmails);
  const bonusEnabled = Boolean(tournament.score_bonus_enabled);

  async function handleSavePins() {
    if (saving || !hasChanges) return;
    const check = validatePinEmailsClient(emails);
    setChipErrors(check.errorsByIndex);
    if (!check.valid) {
      setSaveError(check.summary);
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      const data = await updatePinnedUsers(tournament.id, emails);
      const list = Array.isArray(data?.items) ? data.items : [];
      const nextOfficial = Array.isArray(data?.official_list) ? data.official_list : null;
      setItems(list);
      setOfficialList(nextOfficial);
      onOfficialListChange?.(nextOfficial);
      const listEmails = list.map((item) => item.email).filter(Boolean);
      setEmails(listEmails);
      setSavedEmails(listEmails);
      setChipErrors({});
      toast.success(isSelectedMode && !nextOfficial ? "Selected users saved" : "Pinned users saved");
      onPinsSaved?.();
    } catch (err) {
      const msg = getErrorMessage(err, "Unable to save pinned users.");
      const emailIssues = err?.details?.emails;
      if (Array.isArray(emailIssues) && emailIssues.length > 0) {
        const nextErrs = {};
        emailIssues.forEach((issue) => {
          if (typeof issue?.index === "number") {
            nextErrs[issue.index] = issue.message || "Invalid email.";
          }
        });
        setChipErrors(nextErrs);
      }
      setSaveError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const prizes = Array.isArray(tournament.prizes) ? tournament.prizes : [];
  const pinSectionAsSelection = isSelectedMode && !hasOfficialList;

  const pinEditorSection = (
    <section
      className={styles.pinnedCard}
      aria-label={pinSectionAsSelection ? "Selected users" : "Pinned users"}
    >
      <div className={styles.pinnedCardHead}>
        <h2>
          <Pin size={17} aria-hidden="true" />{" "}
          {pinSectionAsSelection ? "Selected users" : "Pinned users"}
        </h2>
        <span className={styles.muted}>
          {emails.length} {pinSectionAsSelection ? "selected" : "pinned"}
        </span>
      </div>

      {loading ? (
        <TableSkeleton rows={2} />
      ) : error ? (
        <ErrorState title="Couldn't load pinned users" message={error} onRetry={loadPins} />
      ) : (
        <>
          {items.length > 0 && (
            <div className={styles.pinnedListRows}>
              {items.map((pin) => {
                const statusText = !pin.entry_id
                  ? "Not joined"
                  : pin.entry_status === "PROVISIONING"
                    ? "Account being created"
                    : null;

                return (
                  <div key={pin.user_id || pin.email} className={styles.pinnedListRow}>
                    <div className={styles.pinnedRowMeta}>
                      <span className={pinSectionAsSelection ? styles.selectedPlaceTag : styles.pinTag}>
                        {pinSectionAsSelection ? `${ordinal(pin.pin_order)} place` : `#${pin.pin_order}`}
                      </span>
                      <strong>{pin.email}</strong>
                      {statusText ? (
                        <span className={styles.muted} style={{ fontSize: 12.5 }}>
                          {statusText}
                        </span>
                      ) : (
                        <StatusBadge status={pin.entry_status} />
                      )}
                      {bonusEnabled && Number(pin.score_bonus) > 0 && (
                        <span className={styles.bonusAppliedChip}>
                          +{money(pin.score_bonus, true)}
                        </span>
                      )}
                      {pin.settlement_adjustment !== null &&
                        pin.settlement_adjustment !== undefined &&
                        Number.isFinite(Number(pin.settlement_adjustment)) &&
                        Number(pin.settlement_adjustment) > 0 && (
                          <span
                            className={styles.settlementAdjChip}
                            title="Settlement score adjustment"
                          >
                            +{money(pin.settlement_adjustment, true)} adj
                          </span>
                        )}
                    </div>
                    {bonusEnabled && pin.can_add_score_bonus && canAdjustScore && pin.entry_id && (
                      <button
                        type="button"
                        className={styles.bonusBtn}
                        disabled={bonusBusyId === pin.entry_id}
                        onClick={(event) =>
                          onAddBonus?.(
                            {
                              id: pin.entry_id,
                              email: pin.email,
                              name: pin.email,
                              score_bonus: pin.score_bonus,
                              can_add_score_bonus: true,
                            },
                            event.currentTarget
                          )
                        }
                      >
                        {bonusBusyId === pin.entry_id && (
                          <Loader2 size={12} className={styles.spinner} aria-hidden="true" />
                        )}
                        + Bonus
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <PinnedEmailsInput
            id="settings-pinned-emails"
            emails={emails}
            chipErrors={chipErrors}
            disabled={saving}
            locked={false}
            selectedMode={pinSectionAsSelection}
            prizes={tournament.prizes}
            onChange={(nextEmails) => {
              setEmails(nextEmails);
              setChipErrors({});
              setSaveError(null);
            }}
          />

          {saveError && (
            <small className={styles.error} role="alert">
              {saveError}
            </small>
          )}

          <div className={styles.actionsEnd}>
            <button
              type="button"
              className={styles.primary}
              disabled={saving || !hasChanges}
              title={!hasChanges ? "No changes to save" : undefined}
              onClick={handleSavePins}
            >
              {saving ? (
                <Loader2 size={14} className={styles.spinner} aria-hidden="true" />
              ) : (
                <Save size={14} aria-hidden="true" />
              )}
              Save order
            </button>
          </div>
        </>
      )}
    </section>
  );

  if (!hasOfficialList) {
    return pinEditorSection;
  }

  return (
    <div className={styles.officialCardStack}>
      <section className={styles.pinnedCard} aria-label="Selected users: official places">
        <div className={styles.pinnedCardHead}>
          <h2>
            <Trophy size={17} aria-hidden="true" /> Selected users: official places
          </h2>
          <span className={styles.muted}>{officialList.length} selected</span>
        </div>
        <p className={styles.muted} style={{ margin: 0, fontSize: 13 }}>
          Fixed when the tournament was published.
        </p>
        {officialList.length === 0 ? (
          <p className={styles.muted} style={{ margin: 0, fontSize: 13 }}>
            No users were selected when published.
          </p>
        ) : (
          <div className={styles.officialList}>
            {officialList.map((row) => {
              const rawPrize =
                row.position >= 1 && row.position <= prizes.length
                  ? prizes[row.position - 1]
                  : undefined;
              const prizeNum =
                rawPrize !== undefined && rawPrize !== null && rawPrize !== ""
                  ? Number(rawPrize)
                  : NaN;
              const hasPrize = Number.isFinite(prizeNum) && prizeNum > 0;
              const statusText = !row.entry_id
                ? "Not joined"
                : row.entry_status === "PROVISIONING"
                  ? "Account being created"
                  : null;
              const gotPlace = row.prize_position !== null && row.prize_position !== undefined;
              const noPlaceReason = !row.entry_id
                ? "Not joined"
                : entryLabels[row.entry_status] || row.entry_status || "Not eligible";

              return (
                <div
                  key={`${row.position}-${row.user_id || row.email || "deleted"}`}
                  className={styles.officialRow}
                >
                  <span className={styles.selectedPlace}>{ordinal(row.position)} place</span>
                  {hasPrize ? (
                    <span className={styles.selectedPrize}>{money(prizeNum)} USDT</span>
                  ) : (
                    <span className={styles.selectedNoPrize}>no prize</span>
                  )}
                  <span className={styles.selectedEmail}>
                    {row.email || "Deleted account"}
                  </span>
                  <div className={styles.officialStatusGroup}>
                    {statusText ? (
                      <span className={styles.muted} style={{ fontSize: 12.5 }}>
                        {statusText}
                      </span>
                    ) : (
                      <StatusBadge status={row.entry_status} />
                    )}
                    {isCompleted &&
                      (gotPlace ? (
                        <span className={styles.placementBadgeSelected}>
                          Got {ordinal(row.prize_position)} place
                        </span>
                      ) : (
                        <span className={styles.selectedNoPrize}>
                          No place ({noPlaceReason})
                        </span>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      {pinEditorSection}
    </div>
  );
}

function TournamentSettings({
  tournament,
  editable,
  canAdjustScore,
  bonusBusyId,
  pinsRefreshKey,
  onPinsSaved,
  onAddBonus,
  onOfficialListChange,
}) {
  const prizes = Array.isArray(tournament.prizes) ? tournament.prizes : [];
  const holidays = Array.isArray(tournament.holidays) ? tournament.holidays : [];
  const sections = [
    [
      "Basics",
      [
        ["Title", tournament.title],
        ["Description", tournament.description],
        ["Auto-schedule", tournament.auto_schedule === false ? "Manual" : "Enabled"],
        ["Prize payout", tournament.auto_distribute === false ? "Manual approval" : "Automatic"],
        [
          "Score bonus",
          tournament.score_bonus_enabled
            ? tournament.score_bonus_amount
              ? `On (default +${money(tournament.score_bonus_amount)})`
              : "On"
            : "Off",
        ],
        [
          "Prize selection",
          isAdminSelectedMode(tournament)
            ? "Selected users take first places"
            : "Ranking by profit",
        ],
        ...(tournament.reserved_positions !== null &&
        tournament.reserved_positions !== undefined
          ? [["Reserved positions", tournament.reserved_positions]]
          : []),
        ["Prizes approved at", tournament.prizes_approved_at ? formatDate(tournament.prizes_approved_at) : "—"],
        ["Settle buffer", `${tournament.settle_buffer_minutes ?? 1} min`],
        ["Settle after", tournament.settle_after ? formatDate(tournament.settle_after) : "—"],
      ],
    ],
    [
      "Schedule",
      [
        ["Entries open", formatDate(tournament.reg_start_at)],
        ["Entries close", formatDate(tournament.reg_end_at)],
        ["Start", formatDate(tournament.start_at)],
        ["End", formatDate(tournament.end_at)],
        ["Trading days", tournament.trading_days ?? "—"],
        ["Holidays", holidays.length ? holidays.map(formatTradingDay).join(", ") : "None"],
      ],
    ],
    [
      "Entry",
      [
        ["Entry fee", `${money(tournament.entry_fee)} USDT`],
        ["Affiliate commission", `${Number(tournament.affiliate_percent ?? 0)}%`],
        ["Demo balance", money(tournament.demo_balance)],
        ["Leverage", tournament.leverage ? `1:${tournament.leverage}` : "—"],
        ["Min entries", tournament.min_entries ?? "—"],
        ["Max entries", tournament.max_entries || "No limit"],
        ["Money fields locked", tournament.money_fields_locked ? "Yes" : "No"],
      ],
    ],
    [
      "Block rules",
      tournament.block_enabled === false
        ? [["Block rule", "Off"]]
        : [
            ["Block rule", "On"],
            [
              "Block at loss of",
              tournament.block_percent !== null && tournament.block_percent !== undefined
                ? `${tournament.block_percent}%`
                : "—",
            ],
            ["Unblock fee", `${money(tournament.unblock_fee ?? 0)} USDT`],
            ["Unblocks allowed", tournament.max_unblocks ?? 0],
          ],
    ],
    [
      "Prizes",
      prizes.length
        ? prizes.map((prize, index) => [`${ordinal(index + 1)} place`, `${money(prize)} USDT`])
        : [["Prizes", "None configured"]],
    ],
  ];

  return (
    <div className={styles.settings}>
      {editable && (
        <div className={styles.actionsEnd}>
          <Link className={styles.secondary} href={`${arenaPath}/${tournament.id}/edit`}>
            <Pencil size={15} aria-hidden="true" /> Edit tournament
          </Link>
        </div>
      )}
      <div className={styles.settingsGrid}>
        {sections.map(([title, values]) => (
          <section key={title} className={styles.settingsCard}>
            <h2>{title}</h2>
            <dl className={styles.review}>
              {values.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value === undefined || value === null || value === "" ? "—" : value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <PinnedUsersCard
        tournament={tournament}
        canAdjustScore={canAdjustScore}
        bonusBusyId={bonusBusyId}
        refreshKey={pinsRefreshKey}
        onPinsSaved={onPinsSaved}
        onAddBonus={onAddBonus}
        onOfficialListChange={onOfficialListChange}
      />
    </div>
  );
}

export default function TournamentDetail({ id }) {
  const { subscribe } = useArena();
  const canAdjustScore = useHasPermission("tournament_score_adjust");
  const [tournament, setTournament] = useState(null);
  const [summary, setSummary] = useState(null);
  const [entriesSummary, setEntriesSummary] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);

  const [tab, setTab] = useState("accounts");

  // Entries state
  const [entries, setEntries] = useState([]);
  const [entriesTotal, setEntriesTotal] = useState(0);
  const [entriesPage, setEntriesPage] = useState(1);
  const [entriesLimit, setEntriesLimit] = useState(50);
  const [entriesQuery, setEntriesQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [entriesStatus, setEntriesStatus] = useState("ALL");
  const [tradingStateFilter, setTradingStateFilter] = useState("ALL");
  const [lockedFilter, setLockedFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("rank");
  const [sortDir, setSortDir] = useState("asc");
  const [entriesLoading, setEntriesLoading] = useState(true);
  const [entriesError, setEntriesError] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Audit log state
  const [history, setHistory] = useState([]);
  const [historyTotal, setHistoryTotal] = useState(0);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyLimit, setHistoryLimit] = useState(50);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  // Quick control busy state
  const [controlBusy, setControlBusy] = useState(false);
  const [pinBusyId, setPinBusyId] = useState(null);

  // Dialog state
  const [dialog, setDialog] = useState(null);
  const [publishPins, setPublishPins] = useState([]);
  const [officialList, setOfficialList] = useState(null);
  const [pinsRefreshKey, setPinsRefreshKey] = useState(0);
  const [reason, setReason] = useState("");
  const [settleNowFlag, setSettleNowFlag] = useState(false);
  const [dialogSubmitting, setDialogSubmitting] = useState(false);
  const [dialogError, setDialogError] = useState(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const prevStatusRef = useRef(null);
  const actionLockRef = useRef(false);

  const hasLoadedDetailRef = useRef(false);
  const hasLoadedEntriesRef = useRef(false);
  const hasLoadedHistoryRef = useRef(false);

  const now = useClock(15000);

  const applySearch = useMemo(
    () =>
      debounce((val) => {
        setDebouncedQuery(val);
        setEntriesPage(1);
      }, 300),
    []
  );

  useEffect(() => {
    return () => applySearch.cancel?.();
  }, [applySearch]);

  const fetchDetailAndSummary = useCallback(
    async ({ background = false } = {}) => {
      if (!background && !hasLoadedDetailRef.current) {
        setLoading(true);
        setError(null);
      }
      try {
        const [detailRes, summaryRes] = await Promise.all([
          getTournamentById(id),
          getTournamentSummary(id).catch(() => null),
        ]);
        setTournament(detailRes);
        if (detailRes?.server_time) {
          setServerOffsetMs(computeServerOffset(detailRes.server_time));
        }
        if (summaryRes) {
          setSummary(summaryRes);
        }
        if (isAdminSelectedMode(detailRes)) {
          const pinsRes = await getPinnedUsers(id).catch(() => null);
          if (pinsRes) {
            setOfficialList(Array.isArray(pinsRes?.official_list) ? pinsRes.official_list : null);
          }
        } else {
          setOfficialList(null);
        }
        hasLoadedDetailRef.current = true;
        setError(null);
        setReconnecting(false);
      } catch (err) {
        const msg = getErrorMessage(err, "Unable to load tournament details.");
        if (hasLoadedDetailRef.current) {
          setReconnecting(true);
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  const fetchEntries = useCallback(
    async ({ background = false } = {}) => {
      if (!background && !hasLoadedEntriesRef.current) {
        setEntriesLoading(true);
        setEntriesError(null);
      }
      try {
        const data = await getTournamentEntries(id, {
          page: entriesPage,
          limit: entriesLimit,
          search: debouncedQuery.trim(),
          status: entriesStatus,
          trading_state: tradingStateFilter,
          trading_locked: lockedFilter === "ALL" ? undefined : lockedFilter,
          sort_by: sortBy,
          sort_dir: sortDir,
        });
        const parsed = extractListData(data);
        setEntries(parsed.items);
        setEntriesTotal(parsed.total);
        if (parsed.summary) {
          setEntriesSummary(parsed.summary);
        }
        hasLoadedEntriesRef.current = true;
        setEntriesError(null);
        setReconnecting(false);
      } catch (err) {
        const msg = getErrorMessage(err, "Unable to load accounts.");
        if (hasLoadedEntriesRef.current) {
          setReconnecting(true);
        } else {
          setEntriesError(msg);
        }
      } finally {
        setEntriesLoading(false);
      }
    },
    [
      id,
      entriesPage,
      entriesLimit,
      debouncedQuery,
      entriesStatus,
      tradingStateFilter,
      lockedFilter,
      sortBy,
      sortDir,
    ]
  );

  const fetchHistory = useCallback(
    async ({ background = false } = {}) => {
      if (!background && !hasLoadedHistoryRef.current) {
        setHistoryLoading(true);
        setHistoryError(null);
      }
      try {
        const data = await getTournamentAuditLog(id, {
          page: historyPage,
          limit: historyLimit,
        });
        const parsed = extractListData(data);
        setHistory(parsed.items);
        setHistoryTotal(parsed.total);
        hasLoadedHistoryRef.current = true;
        setHistoryError(null);
        setReconnecting(false);
      } catch (err) {
        const msg = getErrorMessage(err, "Unable to load audit history.");
        if (hasLoadedHistoryRef.current) {
          setReconnecting(true);
        } else {
          setHistoryError(msg);
        }
      } finally {
        setHistoryLoading(false);
      }
    },
    [id, historyPage, historyLimit]
  );

  useEffect(() => {
    fetchDetailAndSummary();
  }, [fetchDetailAndSummary]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  useEffect(() => {
    if (tab === "history") {
      fetchHistory();
    }
  }, [tab, fetchHistory]);

  const refetchActive = useCallback(() => {
    fetchDetailAndSummary({ background: true });
    if (tab === "accounts") fetchEntries({ background: true });
    if (tab === "history") fetchHistory({ background: true });
  }, [fetchDetailAndSummary, fetchEntries, fetchHistory, tab]);

  useEffect(() => {
    if (!tournament?.status) return;
    if (prevStatusRef.current && prevStatusRef.current !== tournament.status) {
      const label =
        {
          DRAFT: "Draft",
          OPEN: "Open for entry",
          LIVE: "Live",
          SETTLING: "Calculating results",
          COMPLETED: "Completed",
          CANCELLED: "Cancelled",
        }[tournament.status] || tournament.status;
      setLiveAnnouncement(`Tournament status changed to ${label}.`);
    }
    prevStatusRef.current = tournament.status;
  }, [tournament?.status]);

  useEffect(() => {
    return subscribe((eventName, payload) => {
      if (!DETAIL_REFRESH_EVENTS.has(eventName)) return;
      const targetId = payload?.tournament_id || payload?.id;
      if (targetId && String(targetId) !== String(id)) return;
      const messages = {
        account_blocked: "An account was blocked.",
        account_unblocked: "An account was unblocked.",
        trading_locked: "Trading was paused on an account.",
        trading_unlocked: "The hold on an account was removed.",
        entry_confirmed: "A new entry was confirmed.",
        entry_failed: "Account creation failed for an entry.",
        entry_refunded: "An entry was refunded.",
        tournament_started: "Tournament has started.",
        tournament_ended_early: "Tournament was ended early.",
        tournament_completed: "Tournament has completed.",
        tournament_cancelled: "Tournament was cancelled.",
      };
      if (messages[eventName]) {
        setLiveAnnouncement(messages[eventName]);
      }
      refetchActive();
    });
  }, [subscribe, id, refetchActive]);

  const provisioningCount =
    readNum(summary, ["accounts_being_created", "provisioning_count", "provisioning"], null) ?? 0;

  const shouldPoll =
    tournament?.status === "LIVE" ||
    tournament?.status === "SETTLING" ||
    provisioningCount > 0;

  useEffect(() => {
    if (!shouldPoll) return undefined;
    const timer = setInterval(() => {
      if (document.hidden) return;
      refetchActive();
    }, 15000);
    const handleVisibility = () => {
      if (!document.hidden) {
        refetchActive();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [shouldPoll, refetchActive]);

  // Auto-refetch exactly when registration opens or closes so status badge and
  // Pause/Resume button transition automatically without a manual page reload.
  useEffect(() => {
    if (tournament?.status !== "OPEN" || tournament?.reg_paused) return undefined;
    const serverNow = Date.now() + serverOffsetMs;
    const candidates = [tournament.reg_start_at, tournament.reg_end_at]
      .filter(Boolean)
      .map((iso) => Date.parse(iso))
      .filter((ts) => Number.isFinite(ts) && ts > serverNow);
    if (!candidates.length) return undefined;
    const nextTransitionMs = Math.min(...candidates) - serverNow + 1000;
    if (nextTransitionMs > 86400000) return undefined; // > 24h away
    const timer = setTimeout(() => {
      fetchDetailAndSummary({ background: true });
    }, nextTransitionMs);
    return () => clearTimeout(timer);
  }, [
    tournament?.status,
    tournament?.reg_paused,
    tournament?.reg_start_at,
    tournament?.reg_end_at,
    serverOffsetMs,
    fetchDetailAndSummary,
  ]);

  const staleEquityMessage = useMemo(() => {
    if (tournament?.status !== "LIVE" || now === null) return null;
    const serverNow = now + serverOffsetMs;
    const rawTimestamp = summary?.last_equity_at || entriesSummary?.last_equity_at || null;
    if (!rawTimestamp) return null;
    const ageMs = serverNow - Date.parse(rawTimestamp);
    if (!Number.isFinite(ageMs) || ageMs < 120000) return null;
    const mins = Math.floor(ageMs / 60000);
    return `Equity hasn't updated for ${mins} ${mins === 1 ? "minute" : "minutes"}.`;
  }, [tournament?.status, summary, entriesSummary, now, serverOffsetMs]);

  function openDialog(type, entry = null, trigger = null) {
    setReason("");
    setSettleNowFlag(type === "end" && tournament?.status === "SETTLING");
    setDialogError(null);
    setDialog({ type, entry, trigger });
    if (type === "publish" && isAdminSelectedMode(tournament)) {
      getPinnedUsers(id)
        .then((res) => {
          setPublishPins(Array.isArray(res?.items) ? res.items : []);
        })
        .catch(() => setPublishPins([]));
    } else if (type === "publish") {
      setPublishPins([]);
    }
  }

  async function handleToggleRegistration() {
    if (!tournament || controlBusy) return;
    setControlBusy(true);
    try {
      if (tournament.reg_paused) {
        await resumeRegistration(id);
        toast.success("Registration resumed");
      } else {
        await pauseRegistration(id);
        toast.success("Registration paused");
      }
      await fetchDetailAndSummary({ background: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update registration state."));
    } finally {
      setControlBusy(false);
    }
  }

  async function handleToggleAutoSchedule(enabled) {
    if (!tournament || controlBusy) return;
    setControlBusy(true);
    try {
      const res = await setAutoSchedule(id, enabled);
      const nextStep = res?.next_step;
      if (nextStep === "starts_on_next_tick") {
        toast.success("Auto-schedule enabled — tournament will start within ~15s");
      } else if (nextStep === "ends_on_next_tick") {
        toast.success("Auto-schedule enabled — tournament will end within ~15s");
      } else {
        toast.success(enabled ? "Auto-schedule enabled" : "Manual control enabled");
      }
      await fetchDetailAndSummary({ background: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update auto-schedule."));
    } finally {
      setControlBusy(false);
    }
  }

  async function handleToggleAutoDistribute(enabled) {
    if (!tournament || controlBusy) return;
    setControlBusy(true);
    try {
      await setAutoDistribute(id, enabled);
      toast.success(
        enabled
          ? "Auto-distribute enabled — prizes will be paid automatically after settle buffer"
          : "Manual payout enabled — prizes await admin approval"
      );
      await fetchDetailAndSummary({ background: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update prize payout control."));
    } finally {
      setControlBusy(false);
    }
  }

  function handleOpenBonusDialog(entry, trigger = null) {
    if (!entry?.id || !entry.can_add_score_bonus) return;
    openDialog("bonus", entry, trigger);
  }

  async function handleTogglePin(entry) {
    if (!entry?.email || pinBusyId) return;
    setPinBusyId(entry.id);
    try {
      const current = await getPinnedUsers(id);
      const currentEmails = (Array.isArray(current?.items) ? current.items : [])
        .map((item) => item.email)
        .filter(Boolean);
      const targetKey = entry.email.trim().toLowerCase();
      const exists = currentEmails.some((e) => e.trim().toLowerCase() === targetKey);
      const nextEmails = exists
        ? currentEmails.filter((e) => e.trim().toLowerCase() !== targetKey)
        : [...currentEmails, entry.email.trim()];

      const updated = await updatePinnedUsers(id, nextEmails);
      const nextOfficial = Array.isArray(updated?.official_list) ? updated.official_list : null;
      if (isAdminSelectedMode(tournament)) {
        setOfficialList(nextOfficial);
      }
      const asDraftSelection = isAdminSelectedMode(tournament) && !nextOfficial;
      toast.success(
        exists
          ? `${asDraftSelection ? "Removed" : "Unpinned"} ${entry.name || entry.email}`
          : `${asDraftSelection ? "Selected" : "Pinned"} ${entry.name || entry.email}`
      );
      setPinsRefreshKey((k) => k + 1);
      await Promise.all([
        fetchEntries({ background: true }),
        tab === "history" ? fetchHistory({ background: true }) : Promise.resolve(),
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update pinned users."));
    } finally {
      setPinBusyId(null);
    }
  }

  async function handleExportCsv() {
    if (exporting) return;
    setExporting(true);
    try {
      const filename = await exportTournamentEntriesCsv(id);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to export CSV."));
    } finally {
      setExporting(false);
    }
  }

  function handleSortChange(columnKey) {
    if (sortBy === columnKey) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(columnKey);
      setSortDir(
        ["equity", "pnl", "score_bonus", "ranking_score"].includes(columnKey) ? "desc" : "asc"
      );
    }
    setEntriesPage(1);
  }

  async function handleConfirm() {
    if (actionLockRef.current || !dialog) return;
    actionLockRef.current = true;
    setDialogSubmitting(true);
    setDialogError(null);

    try {
      const cleanReason = reason.trim();
      if (dialog.type === "cancel") {
        await cancelTournament(id, cleanReason);
        toast.success("Tournament cancelled");
      } else if (dialog.type === "disqualify") {
        await disqualifyEntry(id, dialog.entry.id, cleanReason);
        toast.success("Account disqualified");
      } else if (dialog.type === "lock") {
        await setEntryTradingLock(id, dialog.entry.id, true, cleanReason);
        toast.success("Account placed on hold");
      } else if (dialog.type === "unlock") {
        await setEntryTradingLock(id, dialog.entry.id, false, cleanReason);
        toast.success("Hold removed");
      } else if (dialog.type === "start") {
        await startTournamentNow(id, cleanReason);
        toast.success("Tournament started");
      } else if (dialog.type === "end") {
        const res = await endAndSettleNow(id, cleanReason, settleNowFlag);
        toast.success(
          res?.buffer_skipped ? "Settling now (buffer skipped)" : "Tournament ended — settling"
        );
      } else if (dialog.type === "publish") {
        await publishTournament(id);
        toast.success("Tournament published");
      }
      setDialog(null);
      await Promise.all([
        fetchDetailAndSummary({ background: true }),
        fetchEntries({ background: true }),
        tab === "history" ? fetchHistory({ background: true }) : Promise.resolve(),
      ]);
    } catch (err) {
      const msg = getErrorMessage(err, "Action failed. Please try again.");
      setDialogError(msg);
      toast.error(msg);
    } finally {
      actionLockRef.current = false;
      setDialogSubmitting(false);
    }
  }

  if (loading) {
    return (
      <>
        <BackLink />
        <div className={styles.skeleton} role="status" aria-label="Loading tournament">
          <div className={styles.skeletonHeader} />
          <div className={styles.skeletonStats}>
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className={styles.skeletonCard}>
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </>
    );
  }

  if (error || !tournament) {
    return (
      <>
        <BackLink />
        <ErrorState message={error || "Tournament unavailable."} onRetry={fetchDetailAndSummary} />
      </>
    );
  }

  const editable = ["DRAFT", "OPEN", "LIVE"].includes(tournament.status);
  const cancellable = ["DRAFT", "OPEN", "LIVE"].includes(tournament.status);
  const canAutoSchedule = ["DRAFT", "OPEN", "LIVE"].includes(tournament.status);
  const canAutoDistribute = ["DRAFT", "OPEN", "LIVE", "SETTLING"].includes(tournament.status);
  const isOpen = tournament.status === "OPEN";
  const isLive = tournament.status === "LIVE";
  const isSettling = tournament.status === "SETTLING";
  const isAutoSchedule = canAutoSchedule && tournament.auto_schedule !== false;
  const isAutoDistribute = tournament.auto_distribute !== false;
  const prizesApproved = Boolean(tournament.prizes_approved_at);
  const manualHint = "Turn off Auto-schedule to use manual controls.";
  const payoutHint = isAutoDistribute
    ? "Turn off Auto-distribute to pay prizes manually."
    : null;

  const entriesCount = readNum(summary, ["entries"], tournament.entries_count ?? 0);
  const entryFeesTotal = readNum(summary, ["entry_fees"], null);
  const unblockFeesTotal = readNum(summary, ["unblock_fees"], null);
  const refundIfCancelled = readNum(summary, ["refund_if_cancelled"], null);
  const prizesSum = readNum(summary, ["prizes_total"], prizeTotal(tournament));
  const affiliateCommissionsPaid = readNum(
    summary,
    ["affiliate_commissions"],
    tournament.affiliate_commissions ?? 0
  );
  const activeCount = readNum(summary, ["active"], readNum(entriesSummary, ["active"], null));
  const blockedCount = readNum(summary, ["blocked"], readNum(entriesSummary, ["blocked"], null));
  const lockedCount = readNum(entriesSummary, ["locked"], tournament.locked_count ?? 0);
  const minEntries = readNum(tournament, ["min_entries"], 1);
  const endPassed =
    Boolean(tournament.end_at) &&
    now !== null &&
    now + serverOffsetMs >= Date.parse(tournament.end_at);
  const belowMinEntries = isOpen && entriesCount < minEntries;
  const startBlockedReason = isAutoSchedule
    ? manualHint
    : endPassed
      ? "End time has passed. Update dates or cancel."
      : belowMinEntries
        ? `Needs at least ${minEntries} ${minEntries === 1 ? "entry" : "entries"} to start (currently ${entriesCount}).`
        : null;
  const endBlockedReason = isLive && isAutoSchedule ? manualHint : null;
  const regBlockedReason = isOpen && isAutoSchedule ? manualHint : null;

  const stats = [
    ["Entries", entriesCount ?? "—", Users],
    ["Entry fees", entryFeesTotal !== null ? money(entryFeesTotal) : "—", CircleDollarSign],
    ["Unblock fees", unblockFeesTotal !== null ? money(unblockFeesTotal) : "—", Coins],
    ["Prizes", money(prizesSum), Trophy],
    ["Affiliate commission paid", money(affiliateCommissionsPaid, true), CircleDollarSign],
    ["Active", activeCount !== null ? activeCount : "—", Activity],
    ["Blocked now", blockedCount !== null ? blockedCount : "—", ShieldAlert],
  ];

  const needsReason =
    dialog &&
    ["cancel", "disqualify", "lock", "unlock", "start", "end"].includes(dialog.type);
  const reasonInvalid = needsReason && (reason.trim().length < 3 || reason.trim().length > 500);

  return (
    <>
      <div className={styles.srOnly} role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      <BackLink />
      <PageHeading
        icon={Trophy}
        title={tournament.title}
        actions={
          <>
            <ReconnectingPill visible={reconnecting} />
            {editable && (
              <Link className={styles.secondary} href={`${arenaPath}/${tournament.id}/edit`}>
                <Pencil size={15} aria-hidden="true" /> Edit
              </Link>
            )}
            {tournament.status === "DRAFT" && (
              <button
                type="button"
                className={styles.primary}
                onClick={(event) => openDialog("publish", null, event.currentTarget)}
              >
                <Send size={15} aria-hidden="true" /> Publish
              </button>
            )}
            {cancellable && (
              <button
                type="button"
                className={styles.danger}
                onClick={(event) => openDialog("cancel", null, event.currentTarget)}
              >
                Cancel tournament
              </button>
            )}
          </>
        }
      >
        <StatusBadge tournament={tournament} now={now !== null ? now + serverOffsetMs : null} />
        <ServerCountdown
          tournament={tournament}
          serverOffsetMs={serverOffsetMs}
          onReachedZero={() => fetchDetailAndSummary({ background: true })}
        />
        {summary?.mock_broker && <span className={styles.mockTag}>Mock broker</span>}
      </PageHeading>

      {(canAutoSchedule || canAutoDistribute || isOpen || isLive || isSettling) && (
        <div className={styles.controlBar} role="region" aria-label="Tournament controls">
          <div className={styles.controlGroup}>
            {canAutoSchedule && (
              <label className={styles.switchLabel}>
                <input
                  type="checkbox"
                  checked={tournament.auto_schedule !== false}
                  disabled={controlBusy}
                  onChange={(event) => handleToggleAutoSchedule(event.target.checked)}
                />
                <span>
                  Auto-schedule{" "}
                  <small className={styles.muted} style={{ fontWeight: 400 }}>
                    {tournament.auto_schedule !== false
                      ? "· Follows start/end times"
                      : "· Manual control"}
                  </small>
                </span>
              </label>
            )}
            {canAutoDistribute && (
              <label className={styles.switchLabel}>
                <input
                  type="checkbox"
                  checked={isAutoDistribute}
                  disabled={controlBusy || prizesApproved}
                  onChange={(event) => handleToggleAutoDistribute(event.target.checked)}
                />
                <span>
                  Auto-distribute{" "}
                  <small className={styles.muted} style={{ fontWeight: 400 }}>
                    {isAutoDistribute ? "· Auto payout" : "· Manual payout"}
                  </small>
                </span>
              </label>
            )}
          </div>
          <div className={styles.controlGroup}>
            {isOpen && startBlockedReason && (
              <span className={styles.muted} style={{ fontSize: 12.5 }}>
                {startBlockedReason}
              </span>
            )}
            {isLive && endBlockedReason && (
              <span className={styles.muted} style={{ fontSize: 12.5 }}>
                {endBlockedReason}
              </span>
            )}
            {isSettling && !prizesApproved && payoutHint && (
              <span className={styles.muted} style={{ fontSize: 12.5 }}>
                {payoutHint}
              </span>
            )}
            {isSettling && prizesApproved && (
              <span className={styles.muted} style={{ fontSize: 12.5 }}>
                Prizes approved — waiting for accounts to stop.
              </span>
            )}
            {isOpen && (
              <>
                {(tournament.reg_paused || tournament.entry_open === true) && (
                  <button
                    type="button"
                    className={styles.secondary}
                    disabled={controlBusy || Boolean(regBlockedReason)}
                    title={regBlockedReason || undefined}
                    onClick={handleToggleRegistration}
                  >
                    {tournament.reg_paused ? (
                      <>
                        <Play size={14} aria-hidden="true" /> Resume registration
                      </>
                    ) : (
                      <>
                        <Pause size={14} aria-hidden="true" /> Pause registration
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.primary}
                  disabled={controlBusy || Boolean(startBlockedReason)}
                  title={startBlockedReason || undefined}
                  onClick={(event) => openDialog("start", null, event.currentTarget)}
                >
                  <Play size={14} aria-hidden="true" /> Start now
                </button>
              </>
            )}
            {isLive && (
              <button
                type="button"
                className={styles.danger}
                disabled={controlBusy || Boolean(endBlockedReason)}
                title={endBlockedReason || undefined}
                onClick={(event) => openDialog("end", null, event.currentTarget)}
              >
                <Square size={14} aria-hidden="true" /> End Tournament
              </button>
            )}
            {isSettling && !prizesApproved && (
              <button
                type="button"
                className={styles.primary}
                disabled={controlBusy || Boolean(payoutHint)}
                title={payoutHint || undefined}
                onClick={(event) => openDialog("distribute", null, event.currentTarget)}
              >
                <Coins size={14} aria-hidden="true" /> Pay prizes now
              </button>
            )}
          </div>
        </div>
      )}

      {isSettling && (
        <p className={styles.infoBanner} role="status">
          <Info size={17} aria-hidden="true" />
          {prizesApproved
            ? "Prizes approved. They will be paid as soon as every account is stopped."
            : tournament.awaiting_distribution
              ? "Prizes are awaiting manual payout approval. Review the accounts list, then click Pay prizes now."
              : tournament.settle_after
                ? `Calculating final results. Payout scheduled for ${formatDate(tournament.settle_after)}.`
                : "Calculating final results. This can take a few minutes."}
        </p>
      )}
      {provisioningCount > 0 && (
        <p className={styles.notice} role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          {provisioningCount === 1
            ? "1 account is still being created."
            : `${provisioningCount} accounts are still being created.`}
        </p>
      )}
      {lockedCount > 0 && (
        <p className={styles.notice} role="status">
          <Lock size={17} aria-hidden="true" />
          {lockedCount === 1
            ? "1 ranked account is currently on hold."
            : `${lockedCount} ranked accounts are currently on hold.`}
        </p>
      )}
      {staleEquityMessage && (
        <p className={styles.notice} role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          {staleEquityMessage}
        </p>
      )}
      {tournament.cancel_reason && (
        <p className={styles.notice}>Cancellation reason: {tournament.cancel_reason}</p>
      )}
      {isAdminSelectedMode(tournament) &&
        tournament.status === "COMPLETED" &&
        summary?.eligible_selected !== null &&
        summary?.eligible_selected !== undefined && (
          <p className={styles.infoBanner} role="status">
            <Info size={17} aria-hidden="true" />
            <span>
              Selected users placed: <strong>{summary.eligible_selected}</strong> of{" "}
              <strong>{summary.reserved_positions ?? tournament.reserved_positions ?? 0}</strong>.
              Reserved places filled by ranking:{" "}
              <strong>{summary.vacancies_filled_by_score ?? 0}</strong>.
            </span>
          </p>
        )}
      {Array.isArray(summary?.settlement_adjustments) &&
        summary.settlement_adjustments.length > 0 && (
          <section className={styles.pinnedCard} aria-label="Settlement score adjustments">
            <div className={styles.pinnedCardHead}>
              <h2>
                <Info size={17} aria-hidden="true" /> Settlement score adjustments
              </h2>
              <span className={styles.muted}>
                {summary.settlement_adjustments.length}{" "}
                {summary.settlement_adjustments.length === 1 ? "entry raised" : "entries raised"}
              </span>
            </div>
            <DataTable
              label="Settlement score adjustments"
              rows={summary.settlement_adjustments}
              rowKey={(row, idx) => row.entry_id || `${row.position ?? idx}`}
              columns={[
                {
                  key: "position",
                  label: "Position",
                  align: "right",
                  nowrap: true,
                  render: (row) =>
                    row.position !== null && row.position !== undefined
                      ? ordinal(row.position)
                      : "—",
                },
                {
                  key: "trader",
                  label: "Trader",
                  render: (row) => (
                    <>
                      <strong>{row.name || row.email || "Trader"}</strong>
                      {row.name && row.email && (
                        <small className={styles.cellSub}>{row.email}</small>
                      )}
                    </>
                  ),
                },
                {
                  key: "placement_source",
                  label: "Placed by",
                  nowrap: true,
                  render: (row) => {
                    if (!row.placement_source) return "—";
                    const isSel = row.placement_source === "ADMIN_SELECTED";
                    return (
                      <span
                        className={
                          isSel
                            ? styles.placementBadgeSelected
                            : styles.placementBadgeRanking
                        }
                      >
                        {placementSourceLabel(row.placement_source)}
                      </span>
                    );
                  },
                },
                {
                  key: "trading_pnl",
                  label: "Trading P&L",
                  align: "right",
                  nowrap: true,
                  render: (row) => {
                    if (row.trading_pnl === null || row.trading_pnl === undefined) return "—";
                    const num = Number(row.trading_pnl);
                    if (!Number.isFinite(num)) return "—";
                    const tone = num < 0 ? styles.loss : num > 0 ? styles.profit : styles.muted;
                    return (
                      <span className={tone}>
                        {num === 0 ? money(0, true) : formatSignedMoney(num, true)}
                      </span>
                    );
                  },
                },
                {
                  key: "score_bonus",
                  label: "Score bonus",
                  align: "right",
                  nowrap: true,
                  render: (row) => {
                    const val = Number(row.score_bonus);
                    if (!Number.isFinite(val) || val <= 0) return "—";
                    return <span className={styles.bonusAppliedChip}>+{money(val, true)}</span>;
                  },
                },
                {
                  key: "amount",
                  label: "Adjustment",
                  align: "right",
                  nowrap: true,
                  render: (row) => {
                    const val = Number(row.amount);
                    if (!Number.isFinite(val) || val <= 0) return "—";
                    return (
                      <span className={styles.settlementAdjChip}>+{money(val, true)}</span>
                    );
                  },
                },
                {
                  key: "ranking_score",
                  label: "Ranking score",
                  align: "right",
                  nowrap: true,
                  render: (row) =>
                    row.ranking_score !== null && row.ranking_score !== undefined ? (
                      <strong>{money(row.ranking_score, true)}</strong>
                    ) : (
                      "—"
                    ),
                },
              ]}
            />
          </section>
        )}

      <div className={styles.stats}>
        {stats.map(([label, value, Icon]) => {
          const isAlert = label === "Blocked now" && Number(blockedCount) > 0;
          const isSuccess = label === "Active" && Number(activeCount) > 0;
          return (
            <div
              key={label}
              className={styles.stat}
              data-alert={isAlert ? "true" : undefined}
              data-tone={isSuccess ? "success" : undefined}
            >
              <span className={styles.statLabel}>{label}</span>
              <span className={styles.statIcon}>
                <Icon size={16} aria-hidden="true" />
              </span>
              <strong>{value}</strong>
            </div>
          );
        })}
      </div>

      <section className={styles.tablePanel} aria-label="Tournament detail">
        <div className={styles.toolbar} data-arena-focus tabIndex={-1}>
          <Filters label="Tournament detail section" items={tabs} value={tab} onChange={setTab} />
        </div>
        {tab === "accounts" && (
          <EntriesTab
            tournament={tournament}
            rows={entries}
            total={entriesTotal}
            loading={entriesLoading}
            error={entriesError}
            page={entriesPage}
            limit={entriesLimit}
            query={entriesQuery}
            statusFilter={entriesStatus}
            tradingStateFilter={tradingStateFilter}
            lockedFilter={lockedFilter}
            sortBy={sortBy}
            sortDir={sortDir}
            exporting={exporting}
            onQueryChange={(val) => {
              setEntriesQuery(val);
              applySearch(val);
            }}
            onStatusChange={(val) => {
              setEntriesStatus(val);
              setEntriesPage(1);
            }}
            onTradingStateChange={(val) => {
              setTradingStateFilter(val);
              setEntriesPage(1);
            }}
            onLockedChange={(val) => {
              setLockedFilter(val);
              setEntriesPage(1);
            }}
            onSortChange={handleSortChange}
            onExportCsv={handleExportCsv}
            onPageChange={setEntriesPage}
            onLimitChange={(val) => {
              setEntriesLimit(val);
              setEntriesPage(1);
            }}
            onClearFilters={() => {
              applySearch.cancel?.();
              setEntriesQuery("");
              setDebouncedQuery("");
              setEntriesStatus("ALL");
              setTradingStateFilter("ALL");
              setLockedFilter("ALL");
              setEntriesPage(1);
            }}
            onRetry={() => fetchEntries()}
            onAction={openDialog}
            canAdjustScore={canAdjustScore}
            onTogglePin={handleTogglePin}
            pinBusyId={pinBusyId}
            onAddBonus={handleOpenBonusDialog}
            bonusBusyId={null}
            officialList={officialList}
          />
        )}
        {tab === "settings" && (
          <TournamentSettings
            tournament={tournament}
            editable={editable}
            canAdjustScore={canAdjustScore}
            bonusBusyId={null}
            pinsRefreshKey={pinsRefreshKey}
            onPinsSaved={() => fetchEntries({ background: true })}
            onOfficialListChange={setOfficialList}
            onAddBonus={(entry, trigger) => {
              const matched = entries.find((item) => item.id === entry.id);
              handleOpenBonusDialog(matched || entry, trigger);
            }}
          />
        )}
        {tab === "history" &&
          (historyLoading ? (
            <TableSkeleton rows={4} />
          ) : historyError ? (
            <ErrorState message={historyError} onRetry={() => fetchHistory()} />
          ) : (
            <>
              <AuditLogTable items={history} />
              <PaginationBar
                page={historyPage}
                limit={historyLimit}
                total={historyTotal}
                onPageChange={setHistoryPage}
                onLimitChange={(val) => {
                  setHistoryLimit(val);
                  setHistoryPage(1);
                }}
              />
            </>
          ))}
      </section>

      {dialog?.type === "history" && (
        <EntryHistoryDialog
          tournamentId={id}
          entry={dialog.entry}
          returnFocus={dialog.trigger}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "trades" && (
        <EntryTradesDialog
          tournamentId={id}
          entry={dialog.entry}
          returnFocus={dialog.trigger}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog?.type === "distribute" && (
        <DistributePrizesDialog
          tournament={tournament}
          returnFocus={dialog.trigger}
          onClose={() => setDialog(null)}
          onSuccess={async () => {
            setDialog(null);
            await Promise.all([
              fetchDetailAndSummary({ background: true }),
              fetchEntries({ background: true }),
              tab === "history" ? fetchHistory({ background: true }) : Promise.resolve(),
            ]);
          }}
        />
      )}

      {dialog?.type === "bonus" && (
        <AddScoreBonusDialog
          tournament={tournament}
          entry={dialog.entry}
          returnFocus={dialog.trigger}
          onClose={() => setDialog(null)}
          onSuccess={async () => {
            setDialog(null);
            setPinsRefreshKey((k) => k + 1);
            await Promise.all([
              fetchDetailAndSummary({ background: true }),
              fetchEntries({ background: true }),
              tab === "history" ? fetchHistory({ background: true }) : Promise.resolve(),
            ]);
          }}
        />
      )}

      {dialog && !["history", "trades", "distribute", "bonus"].includes(dialog.type) && (
        <ConfirmDialog
          title={
            {
              cancel: "Cancel tournament?",
              publish: `Publish ${tournament.title}?`,
              start: "Start tournament now?",
              end: isSettling ? "Skip settle buffer?" : "End Tournament?",
              lock: `Put ${dialog.entry?.name || "account"} on hold?`,
              unlock: `Remove hold from ${dialog.entry?.name || "account"}?`,
              disqualify: `Disqualify ${dialog.entry?.name || "account"}?`,
            }[dialog.type]
          }
          description={
            {
              cancel:
                entriesCount === 0
                  ? "No users have joined yet. Cancelling can't be undone."
                  : refundIfCancelled !== null
                    ? `${entriesCount} ${entriesCount === 1 ? "user" : "users"} will be refunded ${money(refundIfCancelled)} in entry and unblock fees. This can't be undone.`
                    : "All entry and unblock fees will be refunded to participants. This can't be undone.",
              publish: "Users will be able to see this tournament.",
              start:
                "Entries close at once, even if the registration end time has not passed. Trading turns on within ~15 seconds.",
              end: isSettling
                ? "Prizes will be paid immediately without waiting for the settle buffer."
                : "Every account is stopped, final equity is read, and prizes are paid after the settle buffer. This can't be undone.",
              lock: "Trading is turned off and open trades are closed within ~15 seconds. The account keeps its rank and can still win a prize.",
              unlock: "The hold will be removed and the user will be notified (without the reason).",
              disqualify:
                "This account loses its rank and prize eligibility. Entry fees are kept. This can't be undone.",
            }[dialog.type]
          }
          returnFocus={dialog.trigger}
          onClose={() => {
            if (!dialogSubmitting) setDialog(null);
          }}
          onConfirm={handleConfirm}
          confirmLabel={
            {
              cancel: "Cancel tournament",
              publish: "Publish tournament",
              start: "Start now",
              end: isSettling ? "Settle now" : "End Tournament",
              lock: "Put on hold",
              unlock: "Remove hold",
              disqualify: "Disqualify account",
            }[dialog.type]
          }
          danger={["cancel", "end", "disqualify"].includes(dialog.type)}
          submitting={dialogSubmitting}
          error={dialogError}
          disabled={Boolean(reasonInvalid)}
        >
          {dialog.type === "publish" ? (
            <>
              <dl className={styles.review}>
                <div>
                  <dt>Starts</dt>
                  <dd>{formatDate(tournament.start_at)}</dd>
                </div>
                <div>
                  <dt>Ends</dt>
                  <dd>{formatDate(tournament.end_at)}</dd>
                </div>
                <div>
                  <dt>Entry fee / demo balance</dt>
                  <dd>
                    {money(tournament.entry_fee)} / {money(tournament.demo_balance)}
                  </dd>
                </div>
                <div>
                  <dt>Total prizes</dt>
                  <dd>{money(prizesSum)}</dd>
                </div>
              </dl>
              {isAdminSelectedMode(tournament) && publishPins.length > 0 && (
                <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
                  <strong style={{ fontSize: 13, color: "var(--warning)" }}>
                    These users get these places when you publish:
                  </strong>
                  <ul className={styles.publishLockedList}>
                    {publishPins.map((pin, index) => {
                      const prizeList = Array.isArray(tournament.prizes) ? tournament.prizes : [];
                      const rawPrize = index < prizeList.length ? prizeList[index] : null;
                      const pNum = rawPrize !== null && rawPrize !== "" ? Number(rawPrize) : NaN;
                      return (
                        <li key={pin.user_id || pin.email} className={styles.publishLockedRow}>
                          <strong>{ordinal(pin.pin_order ?? index + 1)} place</strong>
                          <span>{pin.email}</span>
                          <em>
                            {Number.isFinite(pNum) && pNum > 0
                              ? `${money(pNum)} USDT`
                              : "no prize"}
                          </em>
                        </li>
                      );
                    })}
                  </ul>
                  <small className={styles.muted}>
                    The places can&apos;t be changed afterwards. You can still change the pinned
                    users: that only changes the order of the list of accounts.
                  </small>
                </div>
              )}
            </>
          ) : (
            <>
              <Field
                name="action-reason"
                label="Reason"
                help="Required (3 to 500 characters)."
              >
                <textarea
                  id="action-reason"
                  required
                  minLength={3}
                  maxLength={500}
                  disabled={dialogSubmitting}
                  value={reason}
                  rows={3}
                  placeholder="Enter a clear reason for the audit log"
                  onChange={(event) => setReason(event.target.value)}
                />
              </Field>
            </>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

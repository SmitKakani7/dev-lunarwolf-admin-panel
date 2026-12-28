export const arenaPath = "/lunar-arena";

export const entryLabels = {
  PROVISIONING: "Creating account",
  ACTIVE: "Active",
  BLOCKING: "Closing trades",
  BLOCKED: "Blocked",
  DISQUALIFIED: "Disqualified",
  CANCELLED: "Cancelled",
  FAILED: "Failed",
};

export const tradingStateLabels = {
  OFF: "Off",
  TURNING_ON: "Turning on",
  ON: "On",
};

export const ERROR_MESSAGES = {
  INSUFFICIENT_BALANCE: "The wallet balance is too low.",
  FORBIDDEN: "You don't have permission for this action.",
  TOURNAMENT_NOT_FOUND: "Tournament not found.",
  ENTRY_NOT_FOUND: "Entry not found.",
  ENTRY_CLOSED: "Entries are closed for this tournament.",
  REGISTRATION_PAUSED: "Registration is currently paused.",
  ALREADY_JOINED: "This user has already joined this tournament.",
  TOURNAMENT_FULL: "This tournament is full.",
  NOT_BLOCKED: "This account is not blocked.",
  UNBLOCK_LIMIT_REACHED: "You have used all your unblocks.",
  ENTRY_TRADING_LOCKED: "This account is currently on hold.",
  TOURNAMENT_NOT_LIVE: "The tournament is not live.",
  CREDENTIALS_NOT_READY: "The account is still being created.",
  ACCOUNT_NOT_READY: "Trades are not available before the account is created.",
  TOURNAMENT_LOCKED: "Money fields can't change after the first entry.",
  TOURNAMENT_NOT_EDITABLE: "This tournament can't be edited in its current status.",
  TOURNAMENT_NOT_CANCELLABLE: "This tournament can no longer be cancelled.",
  TOURNAMENT_NOT_OPEN: "This action is only allowed while the tournament is open.",
  TOURNAMENT_NOT_SETTLING: "The tournament has not ended yet or was cancelled.",
  PRIZES_ALREADY_PAID: "Prizes have already been paid for this tournament.",
  MIN_ENTRIES_NOT_MET: "Not enough entries to start this tournament.",
  TOURNAMENT_END_PASSED: "The end time has already passed. Update the dates or cancel.",
  ENTRY_NOT_LOCKABLE: "This account can't be locked or unlocked in its current state.",
  ENTRY_NOT_DISQUALIFIABLE: "This account can't be disqualified in its current state.",
  VALIDATION_ERROR: "Please check the highlighted fields.",
  BROKER_UNAVAILABLE: "The broker isn't responding. Please try again later.",
};

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.message && typeof error.message === "string") {
    return error.message;
  }
  if (error?.error_code && ERROR_MESSAGES[error.error_code]) {
    return ERROR_MESSAGES[error.error_code];
  }
  return fallback;
}

export const defaultSettings = {
  title: "",
  description: "",
  entryOpens: "",
  entryCloses: "",
  start: "",
  end: "",
  holidays: [],
  entryFee: "10",
  demoBalance: "1000",
  leverage: "100",
  minEntries: "1",
  maxEntries: "",
  blockPercent: "20",
  unblockFee: "5",
  maxUnblocks: "2",
  prizes: ["1000", "750", "500", "250", "100"],
  autoSchedule: true,
  autoDistribute: true,
  settleBufferMinutes: "1",
};

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const preciseDollars = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const scheduleDay = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const utcDateTime = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
const ordinals = new Intl.PluralRules("en", { type: "ordinal" });

let cachedLocalFormatter = null;
let cachedLocalShortFormatter = null;

function getLocalFormatter(withWeekday = false) {
  const options = {
    ...(withWeekday ? { weekday: "short" } : { year: "numeric" }),
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    ...(withWeekday ? { timeZoneName: "short" } : {}),
  };
  if (withWeekday) {
    if (!cachedLocalShortFormatter) {
      cachedLocalShortFormatter = new Intl.DateTimeFormat(undefined, options);
    }
    return cachedLocalShortFormatter;
  }
  if (!cachedLocalFormatter) {
    cachedLocalFormatter = new Intl.DateTimeFormat(undefined, options);
  }
  return cachedLocalFormatter;
}

export function getLocalTimeZoneLabel() {
  try {
    const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: "short" }).formatToParts(
      new Date()
    );
    return parts.find((p) => p.type === "timeZoneName")?.value || "Local";
  } catch {
    return "Local";
  }
}

export function money(value, precise = false) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return "—";
  return (precise ? preciseDollars : dollars).format(num);
}

export function formatDate(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return getLocalFormatter(false).format(parsed);
}

export function formatUtcDate(date) {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return `${utcDateTime.format(parsed)} UTC`;
}

export function formatTradingDay(date) {
  if (!date) return "—";
  const raw = date.length === 10 ? `${date}T00:00:00Z` : date;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return String(date);
  return scheduleDay.format(parsed);
}

const istDateTime = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

export function formatSchedulePair(iso) {
  if (!iso) return [];
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return [];
  return [
    `${istDateTime.format(parsed)} IST`,
    `${utcDateTime.format(parsed)} UTC`,
  ];
}

export function ordinal(rank) {
  return rank + ({ one: "st", two: "nd", few: "rd" }[ordinals.select(rank)] || "th");
}

export function computeServerOffset(serverTime) {
  if (!serverTime) return 0;
  const ms = Date.parse(serverTime);
  if (!Number.isFinite(ms)) return 0;
  return ms - Date.now();
}

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30 (no DST)

export function toIstInput(isoString) {
  if (!isoString) return "";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return new Date(parsed.getTime() + IST_OFFSET_MS).toISOString().slice(0, 16);
}

export function fromIstInput(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (/(Z|[+-]\d{2}:\d{2})$/i.test(trimmed)) {
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? null : trimmed;
  }
  const withSeconds = trimmed.length === 16 ? `${trimmed}:00` : trimmed;
  const iso = `${withSeconds}+05:30`;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return iso;
}

export function toUtcInput(isoString) {
  if (!isoString) return "";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 16);
}

export function fromUtcInput(value) {
  if (!value) return null;
  const raw =
    value.length === 16
      ? `${value}:00Z`
      : /(Z|[+-]\d{2}:\d{2})$/i.test(value)
        ? value
        : `${value}Z`;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function prizeTotal(prizesOrTournament) {
  if (
    prizesOrTournament &&
    !Array.isArray(prizesOrTournament) &&
    typeof prizesOrTournament.prizes_total === "number"
  ) {
    return prizesOrTournament.prizes_total;
  }
  const list = Array.isArray(prizesOrTournament)
    ? prizesOrTournament
    : Array.isArray(prizesOrTournament?.prizes)
      ? prizesOrTournament.prizes
      : [];
  return (
    list.reduce((total, prize) => {
      const value = Number(prize);
      return total + (Number.isFinite(value) ? Math.round(value * 100) : 0);
    }, 0) / 100
  );
}

export function tournamentLabel(tournament, now) {
  if (!tournament) return "—";
  if (tournament.status === "OPEN") {
    if (tournament.reg_paused) return "Registration paused";
    const regStart = tournament.reg_start_at ? Date.parse(tournament.reg_start_at) : NaN;
    if (now !== null && now !== undefined && Number.isFinite(regStart) && regStart > now) {
      return "Entries scheduled";
    }
    if (typeof tournament.entry_open === "boolean") {
      return tournament.entry_open ? "Open for entry" : "Starting soon";
    }
    if (now !== null && now !== undefined) {
      const regEnd = tournament.reg_end_at ? Date.parse(tournament.reg_end_at) : NaN;
      if (Number.isFinite(regEnd) && regEnd <= now) return "Starting soon";
    }
    return "Open for entry";
  }
  return (
    {
      DRAFT: "Draft",
      LIVE: "Live",
      SETTLING: "Calculating results",
      COMPLETED: "Completed",
      CANCELLED: "Cancelled",
    }[tournament.status] || String(tournament.status || "—")
  );
}

export function mapTournamentToForm(apiTournament) {
  if (!apiTournament) return { ...defaultSettings };
  return {
    title: apiTournament.title ?? "",
    description: apiTournament.description ?? "",
    entryOpens: toIstInput(apiTournament.reg_start_at_ist || apiTournament.reg_start_at),
    entryCloses: toIstInput(apiTournament.reg_end_at_ist || apiTournament.reg_end_at),
    start: toIstInput(apiTournament.start_at_ist || apiTournament.start_at),
    end: toIstInput(apiTournament.end_at_ist || apiTournament.end_at),
    holidays: Array.isArray(apiTournament.holidays)
      ? apiTournament.holidays.map((d) => String(d).slice(0, 10))
      : [],
    entryFee:
      apiTournament.entry_fee !== undefined && apiTournament.entry_fee !== null
        ? String(apiTournament.entry_fee)
        : "10",
    demoBalance:
      apiTournament.demo_balance !== undefined && apiTournament.demo_balance !== null
        ? String(apiTournament.demo_balance)
        : "1000",
    leverage:
      apiTournament.leverage !== undefined && apiTournament.leverage !== null
        ? String(apiTournament.leverage)
        : "100",
    minEntries:
      apiTournament.min_entries !== undefined && apiTournament.min_entries !== null
        ? String(apiTournament.min_entries)
        : "1",
    maxEntries:
      apiTournament.max_entries !== undefined && apiTournament.max_entries !== null
        ? String(apiTournament.max_entries)
        : "",
    blockPercent:
      apiTournament.block_percent !== undefined && apiTournament.block_percent !== null
        ? String(apiTournament.block_percent)
        : "20",
    unblockFee:
      apiTournament.unblock_fee !== undefined && apiTournament.unblock_fee !== null
        ? String(apiTournament.unblock_fee)
        : "0",
    maxUnblocks:
      apiTournament.max_unblocks !== undefined && apiTournament.max_unblocks !== null
        ? String(apiTournament.max_unblocks)
        : "0",
    prizes:
      Array.isArray(apiTournament.prizes) && apiTournament.prizes.length > 0
        ? apiTournament.prizes.map((p) => String(p))
        : ["1000"],
    autoSchedule:
      typeof apiTournament.auto_schedule === "boolean" ? apiTournament.auto_schedule : true,
    autoDistribute:
      typeof apiTournament.auto_distribute === "boolean" ? apiTournament.auto_distribute : true,
    settleBufferMinutes:
      apiTournament.settle_buffer_minutes !== undefined &&
      apiTournament.settle_buffer_minutes !== null
        ? String(apiTournament.settle_buffer_minutes)
        : "1",
  };
}

export function mapFormToCreatePayload(settings) {
  const payload = {
    title: settings.title.trim(),
    description: settings.description.trim() || undefined,
    reg_start_at: fromIstInput(settings.entryOpens),
    reg_end_at: fromIstInput(settings.entryCloses),
    start_at: fromIstInput(settings.start),
    end_at: fromIstInput(settings.end),
    holidays: (settings.holidays || []).filter(Boolean),
    entry_fee: Number(settings.entryFee),
    demo_balance: Number(settings.demoBalance),
    leverage: Number(settings.leverage),
    min_entries: Number(settings.minEntries),
    block_percent: Number(settings.blockPercent),
    unblock_fee: Number(settings.unblockFee),
    max_unblocks: Number(settings.maxUnblocks),
    prizes: settings.prizes.map((p) => Number(p)),
    auto_schedule: Boolean(settings.autoSchedule),
    auto_distribute: Boolean(settings.autoDistribute),
    settle_buffer_minutes: Number(settings.settleBufferMinutes),
  };
  if (settings.maxEntries !== "" && settings.maxEntries !== null && settings.maxEntries !== undefined) {
    payload.max_entries = Number(settings.maxEntries);
  }
  return payload;
}

/**
 * Per API spec 6.5:
 * - Send only fields that changed.
 * - Never send `auto_schedule` or `auto_distribute` (use dedicated POST toggles instead).
 * - On LIVE: only `title`, `description`, and `settle_buffer_minutes`.
 * - When `money_fields_locked` is true: omit money fields.
 */
export function mapFormToUpdatePayload(settings, initialSettings, tournament) {
  const isLive = tournament?.status === "LIVE";
  const moneyLocked = Boolean(tournament?.money_fields_locked || (tournament?.entries_count ?? 0) > 0);

  const full = mapFormToCreatePayload(settings);
  delete full.auto_schedule;
  delete full.auto_distribute;
  const baseline = mapFormToCreatePayload(initialSettings);
  delete baseline.auto_schedule;
  delete baseline.auto_distribute;

  // Handle cleared maxEntries explicitly
  if (settings.maxEntries === "" && initialSettings.maxEntries !== "") {
    full.max_entries = null;
  }

  const MONEY_KEYS = new Set([
    "entry_fee",
    "demo_balance",
    "leverage",
    "prizes",
    "block_percent",
    "unblock_fee",
    "max_unblocks",
  ]);
  const LIVE_ALLOWED = new Set(["title", "description", "settle_buffer_minutes"]);

  const diff = {};
  for (const key of new Set([...Object.keys(full), ...Object.keys(baseline)])) {
    if (isLive && !LIVE_ALLOWED.has(key)) continue;
    if (moneyLocked && MONEY_KEYS.has(key)) continue;
    const nextVal = full[key];
    const prevVal = baseline[key];
    if (JSON.stringify(nextVal) !== JSON.stringify(prevVal)) {
      diff[key] = nextVal === undefined ? null : nextVal;
    }
  }
  return diff;
}

export function mapSchedulePreviewPayload(settings) {
  return {
    start_at: fromIstInput(settings.start),
    end_at: fromIstInput(settings.end),
    holidays: (settings.holidays || []).filter(Boolean),
  };
}

export const API_FIELD_TO_FORM = {
  title: "title",
  description: "description",
  reg_start_at: "entryOpens",
  reg_end_at: "entryCloses",
  start_at: "start",
  end_at: "end",
  holidays: "holidays",
  entry_fee: "entryFee",
  demo_balance: "demoBalance",
  leverage: "leverage",
  min_entries: "minEntries",
  max_entries: "maxEntries",
  block_percent: "blockPercent",
  unblock_fee: "unblockFee",
  max_unblocks: "maxUnblocks",
  prizes: "prizes",
  settle_buffer_minutes: "settleBufferMinutes",
};

export function mapApiFieldErrors(fieldErrors) {
  if (!fieldErrors || typeof fieldErrors !== "object") return {};
  const next = {};
  for (const [key, msg] of Object.entries(fieldErrors)) {
    const mapped = API_FIELD_TO_FORM[key] || key;
    next[mapped] = Array.isArray(msg) ? msg.join(" ") : String(msg);
  }
  return next;
}

export function extractListData(data) {
  if (Array.isArray(data)) {
    return { items: data, total: data.length, summary: null, raw: data };
  }
  const items = Array.isArray(data?.items)
    ? data.items
    : Array.isArray(data?.withdrawals)
      ? data.withdrawals
      : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.tournaments)
          ? data.tournaments
          : Array.isArray(data?.entries)
            ? data.entries
            : Array.isArray(data?.logs)
              ? data.logs
              : [];
  const total =
    typeof data?.total === "number"
      ? data.total
      : typeof data?.count === "number"
        ? data.count
        : items.length;
  return {
    items,
    total,
    page: typeof data?.page === "number" ? data.page : undefined,
    limit: typeof data?.limit === "number" ? data.limit : undefined,
    summary: data?.summary && typeof data.summary === "object" ? data.summary : null,
    counts: data?.counts || data?.status_counts || null,
    serverTime: data?.server_time || data?.updated_at || null,
    raw: data,
  };
}

export function validateSettings(settings, { isLive = false, moneyLocked = false } = {}) {
  const errors = {};
  const titleTrim = settings.title.trim();
  if (!titleTrim || titleTrim.length < 3) {
    errors.title = "Enter a title of 3 to 150 characters.";
  } else if (titleTrim.length > 150) {
    errors.title = "Title must be 150 characters or fewer.";
  }
  if (settings.description.length > 5000) {
    errors.description = "Description must be 5,000 characters or fewer.";
  }

  const bufferRaw = String(settings.settleBufferMinutes ?? "").trim();
  if (!/^\d+$/.test(bufferRaw) || Number(bufferRaw) < 0 || Number(bufferRaw) > 1440) {
    errors.settleBufferMinutes = "Enter a whole number from 0 to 1,440.";
  }

  if (isLive) return errors;

  const dates = [
    ["entryOpens", "an opening date and time"],
    ["entryCloses", "a closing date and time"],
    ["start", "a start date and time"],
    ["end", "an end date and time"],
  ];
  for (const [key, label] of dates) {
    if (!settings[key] || !fromIstInput(settings[key])) {
      errors[key] = `Enter ${label}.`;
    }
  }
  if (settings.entryOpens && settings.entryCloses && settings.entryOpens >= settings.entryCloses) {
    errors.entryCloses = "Entries must close after they open.";
  }
  if (settings.entryCloses && settings.start && settings.entryCloses > settings.start) {
    errors.start = "Start at or after entries close.";
  }
  if (settings.start && settings.end && settings.end <= settings.start) {
    errors.end = "End time must be after the start time.";
  }

  if (settings.start && !errors.start) {
    const iso = fromIstInput(settings.start);
    const utcDate = new Date(iso);
    const utcDayStr = utcDate.toISOString().slice(0, 10);
    const weekday = utcDate.getUTCDay();
    if (weekday === 0 || weekday === 6 || settings.holidays.includes(utcDayStr)) {
      errors.start = "Start on a trading day (Mon–Fri UTC, not a holiday).";
    }
  }
  if (settings.end && !errors.end) {
    const iso = fromIstInput(settings.end);
    const utcDate = new Date(iso);
    const utcDayStr = utcDate.toISOString().slice(0, 10);
    const weekday = utcDate.getUTCDay();
    if (weekday === 0 || weekday === 6 || settings.holidays.includes(utcDayStr)) {
      errors.end = "End on a trading day (Mon–Fri UTC, not a holiday).";
    }
  }

  if (settings.holidays.length > 60) {
    errors["holiday-0"] = "At most 60 holidays are allowed.";
  }
  settings.holidays.forEach((day, index) => {
    if (!day) errors[`holiday-${index}`] = "Select a holiday date.";
    else if (settings.holidays.indexOf(day) < index)
      errors[`holiday-${index}`] = "This holiday is already listed.";
  });

  const nonMoneyLimits = [
    ["minEntries", 1, Infinity, true],
    ["maxEntries", 1, Infinity, true],
  ];
  const moneyLimits = [
    ["entryFee", 0, 10000000, false],
    ["demoBalance", 0.01, Infinity, false],
    ["leverage", 1, 2000, true],
    ["blockPercent", 1, 99, false],
    ["unblockFee", 0, Infinity, false],
    ["maxUnblocks", 0, 100, true],
  ];
  const limits = moneyLocked ? nonMoneyLimits : [...nonMoneyLimits, ...moneyLimits];

  for (const [key, min, max, whole] of limits) {
    const raw = String(settings[key] ?? "").trim();
    if (key === "maxEntries" && raw === "") continue;
    const pattern = whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/;
    const value = Number(raw);
    if (!pattern.test(raw) || !Number.isFinite(value) || value < min || value > max) {
      errors[key] =
        "Enter " +
        (whole ? "a whole number" : "a number with up to two decimals") +
        (max === Infinity ? ` of ${min} or more.` : ` from ${min} to ${max}.`);
    }
  }
  if (
    !errors.maxEntries &&
    settings.maxEntries &&
    Number(settings.maxEntries) < Number(settings.minEntries)
  ) {
    errors.maxEntries = "Maximum entries must be at least the minimum.";
  }

  if (!moneyLocked) {
    if (!settings.prizes.length || settings.prizes.length > 100) {
      errors["prize-0"] = "Add between 1 and 100 prizes.";
    }
    let prev = Infinity;
    settings.prizes.forEach((prize, index) => {
      const raw = String(prize ?? "").trim();
      const num = Number(raw);
      if (!/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isFinite(num) || num <= 0) {
        errors[`prize-${index}`] = "Enter a prize greater than zero with up to two decimals.";
      } else if (num > prev) {
        errors[`prize-${index}`] = "Prizes must be listed highest first.";
      } else {
        prev = num;
      }
    });
  }

  return errors;
}

export function formatAuditDetails(details) {
  if (!details) return "—";
  if (typeof details === "string") return details;
  if (typeof details === "object") {
    if (details.reason) return String(details.reason);
    const parts = Object.entries(details)
      .filter(([, v]) => v !== null && v !== undefined && v !== "")
      .map(([k, v]) => `${k.replace(/_/g, " ")}: ${typeof v === "object" ? JSON.stringify(v) : v}`);
    return parts.length ? parts.join(" · ") : "—";
  }
  return String(details);
}

export function formatAuditAction(action) {
  if (!action) return "—";
  const text = String(action).replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

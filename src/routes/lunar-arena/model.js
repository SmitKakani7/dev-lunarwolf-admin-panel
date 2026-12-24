export const arenaPath = "/lunar-arena";

export const entryLabels = {
  PROVISIONING: "Creating account",
  ACTIVE: "Active",
  BLOCKING: "Blocked",
  BLOCKED: "Blocked",
  DISQUALIFIED: "Disqualified",
  REFUNDED: "Refunded"
};

export const defaultSettings = {
  title: "", description: "", entryOpens: "", entryCloses: "", start: "",
  tradingDays: "3", dailyEnd: "20:00", holidays: [],
  entryFee: "10", demoBalance: "1000", leverage: "100",
  minEntries: "10", maxEntries: "", blockPercent: "20",
  unblockFee: "5", maxUnblocks: "2", prizes: ["1000", "750", "500", "250", "100"]
};

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const preciseDollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const scheduleDay = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
const utcTime = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const istTime = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
const ordinals = new Intl.PluralRules("en", { type: "ordinal" });

export function money(value, precise = false) {
  return (precise ? preciseDollars : dollars).format(Number(value));
}

export function formatDate(date) {
  return date ? dateTime.format(new Date(date)) : "—";
}

export function ordinal(rank) {
  return rank + ({ one: "st", two: "nd", few: "rd" }[ordinals.select(rank)] || "th");
}

export function getSchedule(settings) {
  const { start, dailyEnd, tradingDays, holidays } = settings;
  const count = Number(tradingDays);
  if (!start || !dailyEnd || !Number.isInteger(count) || count < 1 || count > 365) return { days: [], end: null };
  const day = new Date(start.slice(0, 10) + "T00:00:00Z");
  if (Number.isNaN(day.getTime())) return { days: [], end: null };

  const days = [];
  const excluded = new Set(holidays);
  while (days.length < count) {
    const date = day.toISOString().slice(0, 10);
    if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6 && !excluded.has(date)) days.push(date);
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return { days, end: days.at(-1) + "T" + dailyEnd + ":00Z" };
}

export function formatTradingDay(date) {
  return scheduleDay.format(new Date(date + "T00:00:00Z"));
}

export function formatScheduleEnd(end) {
  return [utcTime.format(new Date(end)) + " UTC", istTime.format(new Date(end)) + " IST"];
}

export function prizeTotal(settings) {
  return settings.prizes.reduce((total, prize) => {
    const value = Number(prize);
    return total + (Number.isFinite(value) ? Math.round(value * 100) : 0);
  }, 0) / 100;
}

export function entryTotals(tournament) {
  return {
    entries: tournament.accounts.length,
    entryFees: tournament.accounts.length * Number(tournament.settings.entryFee),
    unblockFees: tournament.accounts.reduce((total, entry) => total + (entry.unblocks || 0), 0) * Number(tournament.settings.unblockFee),
    blocked: tournament.accounts.filter(({ status }) => status === "BLOCKED" || status === "BLOCKING").length
  };
}

export function tournamentLabel(tournament, now) {
  if (tournament.status === "OPEN") {
    if (now !== null && now !== undefined) {
      if (Date.parse(tournament.settings.entryCloses + "Z") <= now) return "Starting soon";
      if (Date.parse(tournament.settings.entryOpens + "Z") > now) return "Entries scheduled";
    }
    return "Open for entry";
  }
  return {
    DRAFT: "Draft", LIVE: "Live", SETTLING: "Calculating results",
    COMPLETED: "Completed", CANCELLED: "Cancelled"
  }[tournament.status];
}

export function validateSettings(settings, publishing) {
  const errors = {};
  if (!settings.title.trim()) errors.title = "Enter a tournament title.";

  const dates = [["entryOpens", "an opening date and time"], ["entryCloses", "a closing date and time"], ["start", "a start date and time"]];
  for (const [key, label] of dates) {
    if ((!settings[key] && publishing) || (settings[key] && Number.isNaN(Date.parse(settings[key] + "Z")))) {
      errors[key] = "Enter " + label + ".";
    }
  }
  if (settings.entryOpens && settings.entryCloses && settings.entryOpens >= settings.entryCloses) {
    errors.entryCloses = "Entries must close after they open.";
  }
  if (settings.entryCloses && settings.start && settings.entryCloses > settings.start) {
    errors.start = "Start at or after entries close.";
  }
  if (settings.start && !errors.start) {
    const day = settings.start.slice(0, 10);
    const weekday = new Date(day + "T00:00:00Z").getUTCDay();
    if (weekday === 0 || weekday === 6 || settings.holidays.includes(day)) {
      errors.start = "Start on a market-open day.";
    } else if (settings.dailyEnd && settings.start.slice(11, 16) >= settings.dailyEnd) {
      errors.dailyEnd = "Choose a daily end time after the start time.";
    }
  }
  if (!settings.dailyEnd) errors.dailyEnd = "Enter the daily end time.";

  const limits = [
    ["tradingDays", 1, 365, true], ["entryFee", 0, Infinity, false],
    ["demoBalance", 0.01, Infinity, false], ["leverage", 1, Infinity, true],
    ["minEntries", 1, Infinity, true], ["maxEntries", 1, Infinity, true],
    ["blockPercent", 0.01, 100, false], ["unblockFee", 0, Infinity, false],
    ["maxUnblocks", 0, 100, true]
  ];
  for (const [key, min, max, whole] of limits) {
    const raw = settings[key];
    if (key === "maxEntries" && raw === "") continue;
    const pattern = whole ? /^\d+$/ : /^\d+(\.\d{1,2})?$/;
    const value = Number(raw);
    if (!pattern.test(raw) || !Number.isFinite(value) || value < min || value > max) {
      errors[key] = "Enter " + (whole ? "a whole number" : "a number with up to two decimals") +
        (max === Infinity ? " of " + min + " or more." : " from " + min + " to " + max + ".");
    }
  }
  if (!errors.maxEntries && settings.maxEntries && Number(settings.maxEntries) < Number(settings.minEntries)) {
    errors.maxEntries = "Maximum entries must be at least the minimum.";
  }
  settings.holidays.forEach((day, index) => {
    if (!day) errors["holiday-" + index] = "Select a holiday date.";
    else if (settings.holidays.indexOf(day) < index) errors["holiday-" + index] = "This holiday is already listed.";
  });
  settings.prizes.forEach((prize, index) => {
    if (!/^\d+(\.\d{1,2})?$/.test(prize) || !Number.isFinite(Number(prize)) || Number(prize) <= 0) {
      errors["prize-" + index] = "Enter a prize greater than zero with up to two decimals.";
    }
  });
  return errors;
}

const decemberSettings = {
  ...defaultSettings,
  title: "December Cup", description: "Three market-open days of demo trading.",
  entryOpens: "2026-12-16T06:00", entryCloses: "2026-12-17T07:30", start: "2026-12-17T08:00"
};

const accounts = Array.from({ length: 54 }, (_, index) => {
  const rank = index + 1;
  const status = rank > 51 ? "PROVISIONING" : rank >= 46 ? "BLOCKED" : "ACTIVE";
  const activeEquity = ({ 1: 1240.5, 2: 1198 })[rank] ?? 1190 - (rank - 3) * 9.2;
  const equity = status === "PROVISIONING" ? null : status === "BLOCKED" ? 798.1 - (rank - 48) * .8 : activeEquity;
  return {
    id: "entry-" + rank, rank: equity === null ? null : rank,
    name: ({ 1: "Rahul K.", 2: "Amanda S.", 48: "Vijay P." })[rank] || "Trader " + rank,
    email: ({ 1: "rahul@example.com", 2: "amanda@example.com", 48: "vijay@example.com" })[rank] || "trader" + rank + "@example.com",
    login: equity === null ? "" : String(rank === 48 ? 10234581 : 10234590 + rank),
    equity, pnl: equity === null ? null : equity - 1000, status,
    unblocks: rank >= 3 && rank <= 9 ? 1 : 0
  };
});
accounts[0].login = "10234567";

export const sampleData = {
  tournaments: [
    {
      id: "december-cup", settings: decemberSettings, status: "LIVE", accounts,
      history: [
        { id: "started", time: "2026-12-17T08:00:00Z", by: "System", action: "Tournament started", details: "Trading was enabled." },
        { id: "published", time: "2026-12-15T09:00:00Z", by: "Backend Admin", action: "Tournament published", details: "December Cup" }
      ]
    },
    { id: "january-cup", settings: { ...defaultSettings, title: "January Cup" }, status: "DRAFT", accounts: [], history: [] },
    {
      id: "year-end-challenge", settings: { ...decemberSettings, title: "Year-End Challenge", entryOpens: "2026-12-14T06:00", entryCloses: "2026-12-28T07:30", start: "2026-12-28T08:00" },
      status: "OPEN", accounts: accounts.slice(0, 2).map(entry => ({ ...entry, rank: null, equity: 1000, pnl: 0 })), history: []
    },
    {
      id: "november-cup", settings: { ...decemberSettings, title: "November Cup", entryOpens: "2026-11-18T06:00", entryCloses: "2026-11-19T07:30", start: "2026-11-19T08:00" },
      status: "COMPLETED", accounts: accounts.slice(0, 12), history: [
        { id: "results", time: "2026-11-23T20:00:00Z", by: "System", action: "Results published", details: "Final standings and prizes confirmed." }
      ]
    }
  ],
  withdrawals: [
    { id: "w1", time: "2026-12-16T10:50:00Z", email: "rahul@example.com", amount: 250, network: "TRC20", address: "TX9aDemoAddressOnlyLunarArena4kQ2", status: "PENDING" },
    { id: "w2", time: "2026-12-16T11:20:00Z", email: "amanda@example.com", amount: 125, network: "ERC20", address: "0xDemoAddressOnlyLunarArena53b8", status: "PENDING" },
    { id: "w3", time: "2026-12-16T11:45:00Z", email: "trader3@example.com", amount: 75, network: "TRC20", address: "TY6sDemoAddressOnlyLunarArena9pL3", status: "PENDING" }
  ]
};

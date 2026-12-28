export const ADMIN_PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 400;

export const LEVELS = ["beginner", "intermediate", "advanced", "all_levels"];
export const STATUSES = ["draft", "published", "archived"];
export const SORTS = ["newest", "most_enrolled", "price_low", "price_high"];

/** Allowed status changes, in the order the buttons are shown. */
export const STATUS_ACTIONS = {
  draft: ["published"],
  published: ["archived"],
  archived: ["published", "draft"],
};

export const PURCHASE_STATUS_OPTIONS = [
  { value: "paid", label: "Paid" },
  { value: "refunded", label: "Refunded" },
];

export const MAX_TAGS = 10;
export const MAX_RESOURCES = 5;
export const MAX_ACCESS_DAYS = 36500;
export const RESERVED_SLUGS = ["categories", "payment", "purchases"];

/** The subjects the website's education page is built around. */
export const DEFAULT_CATEGORIES = ["Forex Trading", "Algo Trading", "Arbitrage", "AI Trading"];

export const ROUTES = {
  list: "/recorded-classes",
  categories: "/recorded-classes/categories",
  purchases: "/recorded-classes/purchases",
  classTab: (classId, tab) => `/recorded-classes/${classId}/${tab}`,
};

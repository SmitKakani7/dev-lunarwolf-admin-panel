/**
 * Utility to extract month-year information from a date string or Date object.
 * @param {string|Date} dateVal - Date to parse
 * @returns {{ key: string, name: string }} Object containing sortable key ('YYYY-MM') and display name ('January 2025')
 */
export function getMonthYearInfo(dateVal) {
  if (!dateVal) {
    return { key: "0000-00", name: "Unknown Period" };
  }
  const d = new Date(dateVal);
  if (isNaN(d.getTime())) {
    return { key: "0000-00", name: "Unknown Period" };
  }

  const year = d.getFullYear();
  const monthNum = d.getMonth() + 1;
  const monthKey = `${year}-${String(monthNum).padStart(2, "0")}`;
  const monthName = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return { key: monthKey, name: monthName };
}

/**
 * Group array items by month-year based on a date extractor function.
 * Returns groups sorted chronologically (newest month first).
 * 
 * @param {Array} items - List of items to group
 * @param {Function} dateExtractor - Function that extracts a date value from an item
 * @returns {Array<{ key: string, name: string, items: Array }>} Sorted month groups
 */
export function groupDataByMonth(items = [], dateExtractor = (item) => item?.created_at) {
  const groupsMap = {};

  items.forEach((item) => {
    const dateVal = dateExtractor(item);
    const { key, name } = getMonthYearInfo(dateVal);

    if (!groupsMap[key]) {
      groupsMap[key] = {
        key,
        name,
        items: [],
      };
    }
    groupsMap[key].items.push(item);
  });

  // Sort keys descending (newest month first)
  const sortedKeys = Object.keys(groupsMap).sort((a, b) => b.localeCompare(a));
  return sortedKeys.map((key) => groupsMap[key]);
}

/**
 * Mask phone number showing only last 4 digits
 * @param {string} phoneNumber
 * @returns {string} Masked phone number
 */
export function maskPhoneNumber(phoneNumber) {
  if (!phoneNumber || phoneNumber === "—") return "—";
  const str = String(phoneNumber).trim();
  return str.length > 4
    ? str.slice(0, -4).replace(/./g, "*") + str.slice(-4)
    : str;
}

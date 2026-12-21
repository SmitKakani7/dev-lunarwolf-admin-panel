"use client";
import { useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";

/** Keep list filters in the URL, so Back, refresh and shared links keep them. */
export function useQueryFilters(names) {
  const searchParams = useSearchParams();
  const namesKey = names.join(",");

  const filters = useMemo(() => {
    const values = { page: Math.max(1, parseInt(searchParams.get("page"), 10) || 1) };
    namesKey.split(",").forEach((name) => {
      values[name] = searchParams.get(name) || "";
    });
    return values;
  }, [searchParams, namesKey]);

  const setFilters = useCallback((changes) => {
    const params = new URLSearchParams(window.location.search);
    // Any filter change starts again from the first page.
    const next = "page" in changes ? changes : { ...changes, page: "" };
    Object.entries(next).forEach(([name, value]) => {
      if (value === "" || value === null || value === undefined || (name === "page" && Number(value) <= 1))
        params.delete(name);
      else params.set(name, String(value));
    });
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }, []);

  const hasFilters = namesKey.split(",").some((name) => name !== "sort" && filters[name]);
  const clearFilters = useCallback(
    () => setFilters(Object.fromEntries(namesKey.split(",").map((name) => [name, ""]))),
    [namesKey, setFilters],
  );

  return { filters, setFilters, clearFilters, hasFilters };
}

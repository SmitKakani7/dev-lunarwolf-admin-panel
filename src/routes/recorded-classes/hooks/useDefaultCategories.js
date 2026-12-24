"use client";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { adminClassesApi } from "@/services/recordedClasses/adminApi";
import { DEFAULT_CATEGORIES } from "../constants";

const DEFAULT_KEYS = new Set(DEFAULT_CATEGORIES.map((name) => name.toLowerCase()));

/** True for one of the categories the website always needs. */
export const isDefaultCategory = (category) => DEFAULT_KEYS.has(category?.name?.trim().toLowerCase());

/**
 * Keeps the default categories present and active: any that are missing are created,
 * any that were deactivated are switched back on. Runs whenever the list loads.
 */
export function useDefaultCategories(categories, refresh) {
  const isRunning = useRef(false);

  useEffect(() => {
    if (!categories || isRunning.current) return;
    const byName = new Map(categories.map((item) => [item.name.trim().toLowerCase(), item]));
    const missing = DEFAULT_CATEGORIES.filter((name) => !byName.has(name.toLowerCase()));
    const inactive = categories.filter((item) => isDefaultCategory(item) && !item.is_active);
    if (!missing.length && !inactive.length) return;

    isRunning.current = true;
    (async () => {
      const failed = [];
      for (const name of missing) {
        try {
          await adminClassesApi.createCategory(name);
        } catch (failure) {
          failed.push(`${name}: ${failure.message}`);
        }
      }
      for (const item of inactive) {
        try {
          await adminClassesApi.updateCategory(item.id, { is_active: true });
        } catch (failure) {
          failed.push(`${item.name}: ${failure.message}`);
        }
      }
      if (failed.length) toast.error(`Could not restore default categories. ${failed.join("; ")}`);
      // Stay stopped after a failure so a broken request isn't retried in a loop.
      else isRunning.current = false;
      refresh();
    })();
  }, [categories, refresh]);
}

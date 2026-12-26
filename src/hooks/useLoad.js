"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads data for `key` and ignores answers that arrive late. Pass a null key to wait.
 * `reload` keeps the current data on screen and resolves with the new data, or null.
 */
export function useLoad(key, load) {
  const [state, setState] = useState({ key: null, data: null, error: null });
  const latest = useRef(0);
  const loader = useRef(load);

  useEffect(() => {
    loader.current = load;
  });

  const reload = useCallback(async () => {
    latest.current += 1;
    const id = latest.current;
    try {
      const data = await loader.current();
      if (id === latest.current) setState({ key, data, error: null });
      return data;
    } catch (error) {
      if (id === latest.current) {
        setState((previous) => ({ key, data: previous.key === key ? previous.data : null, error }));
      }
      return null;
    }
  }, [key]);

  useEffect(() => {
    if (key === null) return undefined;
    reload();
    return () => {
      latest.current += 1;
    };
  }, [key, reload]);

  const setData = useCallback((update) => {
    setState((previous) => (previous.key === key ? { ...previous, data: update(previous.data) } : previous));
  }, [key]);

  const isCurrent = key !== null && state.key === key;
  return {
    data: isCurrent ? state.data : null,
    error: isCurrent ? state.error : null,
    isLoading: !isCurrent,
    reload,
    setData,
  };
}

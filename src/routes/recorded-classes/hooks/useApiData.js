"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Load API data with loading / error / reload state.
 * `key` identifies the request: a new key shows the loading state again, `null` waits.
 * A late answer to an old key is ignored.
 */
export function useApiData(key, fetcher) {
  const [state, setState] = useState({ key: null, data: null, meta: null, error: null });
  const fetcherRef = useRef(fetcher);
  const requestRef = useRef(0);
  fetcherRef.current = fetcher;

  const run = useCallback(
    async ({ silent = false } = {}) => {
      if (key === null) return null;
      const request = ++requestRef.current;
      if (!silent) setState({ key: null, data: null, meta: null, error: null });
      try {
        const { data, meta } = await fetcherRef.current();
        if (request === requestRef.current) setState({ key, data, meta, error: null });
        return data;
      } catch (error) {
        // A failed background refresh keeps the data that is already on screen.
        if (request === requestRef.current) {
          setState((prev) =>
            silent && prev.key === key && prev.data ? prev : { key, data: null, meta: null, error },
          );
        }
        return null;
      }
    },
    [key],
  );

  useEffect(() => {
    run();
    return () => {
      requestRef.current += 1;
    };
  }, [run]);

  const setData = useCallback((update) => {
    setState((prev) => ({ ...prev, data: typeof update === "function" ? update(prev.data) : update }));
  }, []);

  return {
    data: state.data,
    meta: state.meta,
    error: state.error,
    loading: state.key !== key || key === null,
    reload: run,
    refresh: useCallback(() => run({ silent: true }), [run]),
    setData,
  };
}

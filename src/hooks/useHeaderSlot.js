"use client";
import { useEffect } from "react";
import { useHeaderActions } from "@/components/header/HeaderContext";

/**
 * Call this in a route component to inject search/buttons into the header.
 * Pass `null` or call with no args to clear.
 *
 * @param {React.ReactNode} node - JSX to render in the header actions area
 * @param {Array} deps - dependency array (re-renders when deps change)
 */
export function useHeaderSlot(node, deps = []) {
    const { setActions, clearActions } = useHeaderActions();

    useEffect(() => {
        setActions(node);
        return () => clearActions();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
}

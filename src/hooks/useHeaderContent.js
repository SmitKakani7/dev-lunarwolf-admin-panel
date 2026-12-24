"use client";
import { useEffect } from "react";
import { useHeader } from "@/components/header/HeaderContext";

/**
 * Inject content (search / buttons) into the sticky header.
 * Pass a render function `() => <JSX />` to avoid stale closure issues.
 * The content is cleared automatically when the component unmounts.
 *
 * @param {() => React.ReactNode} renderContent - factory that returns the JSX
 * @param {any[]} deps - re-render deps (same as useEffect)
 */
export function useHeaderContent(renderContent, deps = []) {
    const { setHeader, clearHeader } = useHeader();

    useEffect(() => {
        setHeader(typeof renderContent === "function" ? renderContent : () => renderContent);
        return () => clearHeader();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);
}

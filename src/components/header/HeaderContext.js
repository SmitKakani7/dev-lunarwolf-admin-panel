"use client";
import { createContext, useContext, useState, useCallback, useRef } from "react";

const HeaderContext = createContext(null);

export function HeaderProvider({ children }) {
    // Store a render function ref so the header always calls the latest version
    // without replacing the JSX node (which would unmount/remount the select).
    const renderRef = useRef(null);
    const [, forceUpdate] = useState(0);

    const setHeader = useCallback((renderFn) => {
        renderRef.current = renderFn;
        forceUpdate((n) => n + 1);
    }, []);

    const clearHeader = useCallback(() => {
        renderRef.current = null;
        forceUpdate((n) => n + 1);
    }, []);

    const headerContent = renderRef.current ? renderRef.current() : null;

    return (
        <HeaderContext.Provider value={{ headerContent, setHeader, clearHeader }}>
            {children}
        </HeaderContext.Provider>
    );
}

export function useHeader() {
    const ctx = useContext(HeaderContext);
    if (!ctx) throw new Error("useHeader must be used inside HeaderProvider");
    return ctx;
}

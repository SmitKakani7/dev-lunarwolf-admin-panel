"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSelector } from "react-redux";
import { List, WalletCards } from "lucide-react";
import { useHasPermission } from "@/hooks/useHasPermission";
import { arenaPath, sampleData } from "./model";
import styles from "./arena.module.scss";

const ArenaContext = createContext(null);

export function useArena() {
  return useContext(ArenaContext);
}

function ArenaPreview({ children, storageKey, actor }) {
  const pathname = usePathname();
  const [data, setData] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      setData(Array.isArray(saved?.tournaments) && Array.isArray(saved?.withdrawals) ? saved : sampleData);
    } catch {
      setData(sampleData);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!data) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(data));
    } catch {
      // The preview remains usable when browser storage is unavailable.
    }
  }, [data, storageKey]);

  function updateTournament(id, update) {
    setData(current => ({
      ...current,
      tournaments: current.tournaments.map(tournament => tournament.id === id ? update(tournament) : tournament)
    }));
  }

  function addTournament(tournament) {
    setData(current => ({ ...current, tournaments: [tournament, ...current.tournaments] }));
  }

  function reviewWithdrawal(id, review) {
    setData(current => ({
      ...current,
      withdrawals: current.withdrawals.map(item => item.id === id ? { ...item, ...review } : item)
    }));
  }

  function audit(action, details, entryId) {
    return { id: crypto.randomUUID(), time: new Date().toISOString(), by: actor, action, details, entryId };
  }

  const withdrawalsActive = pathname === arenaPath + "/withdrawals";
  const pending = data?.withdrawals.filter(item => item.status === "PENDING").length;

  return (
    <main className={styles.arena}>
      <nav className={styles.moduleNav} aria-label="Lunar Arena">
        <Link href={arenaPath} aria-current={withdrawalsActive ? undefined : "page"}>
          <List size={17} aria-hidden="true" /> All tournaments
        </Link>
        <Link href={arenaPath + "/withdrawals"} aria-current={withdrawalsActive ? "page" : undefined}>
          <WalletCards size={17} aria-hidden="true" /> Withdrawals
          {pending > 0 && <span className={styles.count} aria-label={pending + " pending"}>{pending}</span>}
        </Link>
      </nav>
      <p className={styles.preview}>Preview data. Changes are saved for this browser tab only.</p>
      {data ? (
        <ArenaContext.Provider value={{ ...data, updateTournament, addTournament, reviewWithdrawal, audit }}>
          {children}
        </ArenaContext.Provider>
      ) : (
        <div className={styles.skeleton} role="status" aria-label="Loading Lunar Arena">
          <span /><span /><span /><span />
        </div>
      )}
    </main>
  );
}

export default function ArenaLayout({ children }) {
  const allowed = useHasPermission("tournament");
  const { permissions, user } = useSelector(state => state.auth);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const identity = user?.id || user?.email || "admin";
  if (!mounted || permissions === null) return <div className={styles.arena} role="status">Loading Lunar Arena…</div>;
  if (!allowed) return null;
  return (
    <ArenaPreview key={identity} storageKey={"lunar-arena-preview-v1:" + identity} actor={user?.name || user?.email || "Admin"}>
      {children}
    </ArenaPreview>
  );
}

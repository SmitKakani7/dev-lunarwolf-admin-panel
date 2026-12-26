"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { setUserAccess } from "@/api/recordedClasses";
import { fetchUsersFromSupabase } from "@/api/supabaseUsers";
import { useLoad } from "@/hooks/useLoad";
import { ConfirmDialog, Field } from "@/routes/lunar-arena/components";
import arena from "@/routes/lunar-arena/arena.module.scss";
import styles from "./recordedClasses.module.scss";

const getName = user => user.name || [user.first_name, user.last_name].filter(Boolean).join(" ");

export default function GiveAccessDialog({ classId, onClose, onSaved }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [user, setUser] = useState(null);
  const [days, setDays] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const { data, error: searchError, isLoading } = useLoad(search || null, () => fetchUsersFromSupabase({ search, limit: 5 }));

  useEffect(() => {
    const timer = setTimeout(() => setSearch(query.trim().length > 1 ? query.trim() : ""), 350);
    return () => clearTimeout(timer);
  }, [query]);

  async function save() {
    if (saving || !user) return;
    if (days.trim() && !/^[1-9]\d{0,4}$/.test(days.trim())) {
      setError("Enter whole days, or leave empty.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await setUserAccess(classId, { user_id: user.id, action: "grant", ...(days.trim() && { access_days: Number(days) }) });
      toast.success("Access given");
      onSaved();
    } catch (failure) {
      setError(failure.message);
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog title="Give access" description="The user gets the class for free. Nothing is taken from their wallet."
      onClose={onClose} onConfirm={save} confirmLabel={saving ? "Saving…" : "Give access"} disabled={saving || !user}>
      {user ? (
        <div className={styles.row}>
          <strong>{getName(user) || user.email}<span className={arena.cellSub}>{user.email}</span></strong>
          <button type="button" className={arena.secondary} onClick={() => setUser(null)}>Change</button>
        </div>
      ) : (
        <>
          <Field name="access-user" label="Find a user" help="Name or email">
            <input id="access-user" type="search" autoComplete="off" value={query} onChange={event => setQuery(event.target.value)}
              onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} />
          </Field>
          {search && (
            <div role="status" className={arena.muted}>
              {isLoading && "Searching…"}
              {searchError && "The search did not work. Please try again."}
              {data && data.data.length === 0 && "No users found."}
            </div>
          )}
          <ul className={styles.results}>
            {(data?.data || []).map(entry => (
              <li key={entry.id}>
                <button type="button" className={arena.secondary} onClick={() => setUser(entry)}>
                  {[getName(entry), entry.email].filter(Boolean).join(" · ")}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <Field name="access-days" label="Days of access" help="Leave empty to use the class setting" error={error}>
        <input id="access-days" inputMode="numeric" value={days} onChange={event => setDays(event.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}

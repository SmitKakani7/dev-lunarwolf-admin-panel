"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, GripVertical, Loader2, Search, X } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import debounce from "@/utils/debounce";
import { isValidEmailFormat } from "./model";
import styles from "./arena.module.scss";

const MAX_PINS = 6;

function sanitizeSearchTerm(raw) {
  return String(raw || "")
    .replace(/[%(),]/g, " ")
    .trim();
}

function getUserDisplayName(user) {
  const full = `${user?.first_name || ""} ${user?.last_name || ""}`.trim();
  return full || user?.email || "User";
}

/**
 * Reusable chip + searchable registered-user dropdown for pinned user emails
 * (0 to 6, ordered, drag-to-reorder). Sends the exact same `emails: string[]`
 * array whether a user is picked from the dropdown or entered manually.
 */
export default function PinnedEmailsInput({
  id = "pinned-user-emails",
  emails = [],
  onChange,
  chipErrors = {},
  disabled = false,
  placeholder = "Search user by name or email…",
}) {
  const [draft, setDraft] = useState("");
  const [localError, setLocalError] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [options, setOptions] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  const wrapRef = useRef(null);
  const reqIdRef = useRef(0);

  const selectedSet = useMemo(
    () => new Set(emails.map((e) => String(e || "").trim().toLowerCase())),
    [emails]
  );

  const fetchUsers = useMemo(
    () =>
      debounce(async (rawQuery) => {
        const requestId = reqIdRef.current + 1;
        reqIdRef.current = requestId;
        setLoadingUsers(true);
        setFetchError(null);

        try {
          const cleanQuery = sanitizeSearchTerm(rawQuery);
          let query = supabase
            .from("users")
            .select("id, first_name, last_name, email")
            .not("email", "is", null)
            .neq("email", "")
            .order("created_at", { ascending: false })
            .limit(20);

          if (cleanQuery) {
            query = query.or(
              `email.ilike.%${cleanQuery}%,first_name.ilike.%${cleanQuery}%,last_name.ilike.%${cleanQuery}%`
            );
          }

          const { data, error } = await query;
          if (reqIdRef.current !== requestId) return;
          if (error) throw error;

          const unique = [];
          const seenEmails = new Set();
          for (const row of data || []) {
            const em = String(row?.email || "").trim();
            const key = em.toLowerCase();
            if (!em || seenEmails.has(key)) continue;
            seenEmails.add(key);
            unique.push({ ...row, email: em });
          }

          setOptions(unique);
          setActiveIndex(-1);
        } catch {
          if (reqIdRef.current !== requestId) return;
          setOptions([]);
          setFetchError("Unable to load registered users.");
        } finally {
          if (reqIdRef.current === requestId) {
            setLoadingUsers(false);
          }
        }
      }, 250),
    []
  );

  useEffect(() => {
    return () => fetchUsers.cancel?.();
  }, [fetchUsers]);

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const handlePointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setDropdownOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [dropdownOpen]);

  function updatePlacement() {
    const el = wrapRef.current?.querySelector(`.${styles.chipBox}`);
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < 280 && spaceAbove > spaceBelow);
  }

  function openAndLoad(searchText = draft) {
    if (disabled || emails.length >= MAX_PINS) return;
    updatePlacement();
    setDropdownOpen(true);
    fetchUsers(searchText);
  }

  function addRawEmails(rawText) {
    if (disabled) return;
    const parts = String(rawText || "")
      .split(/[\s,;]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (!parts.length) return;

    const next = [...emails];
    const seen = new Set(next.map((e) => e.toLowerCase()));
    let rejected = null;

    for (const part of parts) {
      if (next.length >= MAX_PINS) {
        rejected = `At most ${MAX_PINS} users can be pinned.`;
        break;
      }
      if (!isValidEmailFormat(part)) {
        rejected = `${part} is not a valid email address.`;
        continue;
      }
      const key = part.toLowerCase();
      if (seen.has(key)) {
        rejected = `${part} is already in the list.`;
        continue;
      }
      seen.add(key);
      next.push(part);
    }

    if (next.length !== emails.length) {
      onChange(next);
    }
    setLocalError(rejected);
    setDraft("");
    setActiveIndex(-1);
    if (next.length >= MAX_PINS) {
      setDropdownOpen(false);
    }
  }

  function handleSelectUser(user) {
    if (disabled || !user?.email) return;
    const key = user.email.trim().toLowerCase();
    if (selectedSet.has(key)) return;
    if (emails.length >= MAX_PINS) {
      setLocalError(`At most ${MAX_PINS} users can be pinned.`);
      return;
    }
    const next = [...emails, user.email.trim()];
    onChange(next);
    setDraft("");
    setLocalError(null);
    setActiveIndex(-1);
    if (next.length >= MAX_PINS) {
      setDropdownOpen(false);
    } else {
      fetchUsers("");
    }
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!dropdownOpen) {
        openAndLoad(draft);
        return;
      }
      if (options.length > 0) {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }
    if (event.key === "ArrowUp" && dropdownOpen && options.length > 0) {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1));
      return;
    }
    if (event.key === "Escape") {
      setDropdownOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (event.key === "Enter" && dropdownOpen && activeIndex >= 0 && options[activeIndex]) {
        const picked = options[activeIndex];
        if (!selectedSet.has(picked.email.toLowerCase())) {
          handleSelectUser(picked);
        }
        return;
      }
      if (draft.trim()) {
        addRawEmails(draft);
      }
    } else if (event.key === "Backspace" && !draft && emails.length > 0 && !disabled) {
      onChange(emails.slice(0, -1));
      setLocalError(null);
    }
  }

  function handlePaste(event) {
    const pasted = event.clipboardData?.getData("text");
    if (!pasted) return;
    if (/[\s,;]/.test(pasted) || pasted.includes("@")) {
      event.preventDefault();
      addRawEmails(pasted);
    }
  }

  function handleRemove(index) {
    if (disabled) return;
    onChange(emails.filter((_, i) => i !== index));
    setLocalError(null);
  }

  function handleDrop(targetIndex) {
    if (disabled || dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    const reordered = [...emails];
    const [moved] = reordered.splice(dragIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    onChange(reordered);
    setDragIndex(null);
    setDragOverIndex(null);
    setLocalError(null);
  }

  const errorMessages = Object.entries(chipErrors)
    .filter(([, msg]) => Boolean(msg))
    .map(([idx, msg]) => ({ idx: Number(idx), msg }));

  return (
    <div className={styles.pinInputWrap} ref={wrapRef}>
      <div className={styles.pinCombobox}>
        <div
          className={styles.chipBox}
          data-invalid={errorMessages.length > 0 || Boolean(localError) ? "true" : undefined}
          data-disabled={disabled ? "true" : undefined}
        >
          {emails.map((email, index) => {
            const errMsg = chipErrors[index];
            const isDragging = dragIndex === index;
            const isDragOver = dragOverIndex === index && dragIndex !== index;
            return (
              <span
                key={`${email}-${index}`}
                className={styles.pinChip}
                data-error={errMsg ? "true" : undefined}
                data-dragging={isDragging ? "true" : undefined}
                data-dragover={isDragOver ? "true" : undefined}
                title={errMsg || "Drag to reorder"}
                draggable={!disabled}
                onDragStart={() => setDragIndex(index)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIndex(index);
                }}
                onDragLeave={() => setDragOverIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(index);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
              >
                {!disabled && (
                  <GripVertical size={13} className={styles.chipGrip} aria-hidden="true" />
                )}
                <span className={styles.chipOrder}>{index + 1}</span>
                <span className={styles.chipText}>{email}</span>
                {!disabled && (
                  <button
                    type="button"
                    className={styles.chipRemove}
                    aria-label={`Remove ${email}`}
                    onClick={() => handleRemove(index)}
                  >
                    <X size={13} aria-hidden="true" />
                  </button>
                )}
              </span>
            );
          })}
          {!disabled && emails.length < MAX_PINS && (
            <div className={styles.chipInputWrap}>
              <Search size={14} className={styles.chipSearchIcon} aria-hidden="true" />
              <input
                id={id}
                name="pinned_user_lookup"
                type="search"
                autoComplete="new-password"
                spellCheck={false}
                data-lpignore="true"
                role="combobox"
                aria-expanded={dropdownOpen}
                aria-autocomplete="list"
                aria-controls={`${id}-listbox`}
                className={styles.chipInput}
                value={draft}
                placeholder={emails.length === 0 ? placeholder : "Search or add user…"}
                onFocus={() => openAndLoad(draft)}
                onChange={(event) => {
                  const val = event.target.value;
                  setDraft(val);
                  if (localError) setLocalError(null);
                  updatePlacement();
                  setDropdownOpen(true);
                  fetchUsers(val);
                }}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
              />
            </div>
          )}
        </div>

        {dropdownOpen && !disabled && emails.length < MAX_PINS && (
          <div
            id={`${id}-listbox`}
            role="listbox"
            className={styles.userDropdown}
            data-placement={openUpward ? "top" : "bottom"}
            aria-label="Registered users"
          >
            {loadingUsers ? (
              <div className={styles.userDropdownState}>
                <Loader2 size={14} className={styles.spinner} aria-hidden="true" />
                <span>Searching users…</span>
              </div>
            ) : fetchError ? (
              <div className={styles.userDropdownState}>{fetchError}</div>
            ) : options.length === 0 ? (
              <div className={styles.userDropdownState}>
                {draft.trim()
                  ? "No registered users match this search."
                  : "No registered users found."}
              </div>
            ) : (
              options.map((user, idx) => {
                const isSelected = selectedSet.has(user.email.toLowerCase());
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={user.id || user.email}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={isSelected}
                    className={styles.userOption}
                    data-active={isActive ? "true" : undefined}
                    data-selected={isSelected ? "true" : undefined}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectUser(user);
                    }}
                  >
                    <div className={styles.userOptionText}>
                      <strong>{getUserDisplayName(user)}</strong>
                      <small>{user.email}</small>
                    </div>
                    {isSelected && (
                      <span className={styles.userSelectedTag}>
                        <Check size={12} aria-hidden="true" /> Pinned
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>

      <div className={styles.pinInputFooter}>
        <small className={styles.muted}>
          Select registered users from the dropdown (or paste/type emails). Shown first in this
          order.
        </small>
        <small className={styles.muted}>
          {emails.length} of {MAX_PINS}
        </small>
      </div>
      {localError && (
        <small className={styles.error} role="alert">
          {localError}
        </small>
      )}
      {errorMessages.length > 0 && (
        <ul className={styles.chipErrorList} role="alert">
          {errorMessages.map(({ idx, msg }) => (
            <li key={`${idx}-${msg}`}>
              #{idx + 1}: {msg}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

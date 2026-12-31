"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2, LockKeyhole, Mail, Pin, Plus, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import {
  createTournament,
  getPinnedUsers,
  getTournamentById,
  previewTournamentSchedule,
  publishTournament,
  updatePinnedUsers,
  updateTournament,
} from "@/api/tournaments";
import {
  BackLink,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  PageHeading,
  StatusBadge,
} from "./components";
import PinnedEmailsInput from "./PinnedEmailsInput";
import {
  arenaPath,
  defaultSettings,
  formatDate,
  formatSchedulePair,
  formatTradingDay,
  fromIstInput,
  getErrorMessage,
  isAdminSelectedMode,
  mapApiFieldErrors,
  mapFormToCreatePayload,
  mapFormToUpdatePayload,
  mapSchedulePreviewPayload,
  mapTournamentToForm,
  money,
  ordinal,
  prizeTotal,
  validatePinEmailsClient,
  validateSettings,
} from "./model";
import styles from "./arena.module.scss";

const help = {
  end: "Must be on a trading day (Mon–Fri, not a holiday) while the market is open. Max 60 trading days.",
  minEntries: "If fewer people join at the start, the tournament is cancelled and everyone is refunded.",
  maxEntries: "Leave empty for no limit.",
  affiliatePercent: "Share of each entry fee for the user who referred the participant. Paid when the tournament is completed. 0 = no commission.",
  blockPercent: "Trading stops when equity falls by this much (1% to 99%).",
  maxUnblocks: "0 means a blocked account can't continue.",
  settleBufferMinutes: "Minutes between the end of trading and prize payout (0 to 1,440).",
};

function SchedulePreview({ settings, scoreBonusAmount = null, published = false, officialList = null }) {
  const [preview, setPreview] = useState({
    trading_dates: [],
    trading_days: null,
    start_at_ist: null,
    end_at_ist: null,
  });
  const [loading, setLoading] = useState(false);
  const [previewError, setPreviewError] = useState(null);
  const reqIdRef = useRef(0);

  const scheduleKey = JSON.stringify({
    start: settings.start,
    end: settings.end,
    holidays: settings.holidays,
  });

  useEffect(() => {
    const hasValidInputs =
      Boolean(settings.start) &&
      Boolean(settings.end) &&
      settings.end > settings.start &&
      settings.holidays.every((d) => Boolean(d));

    if (!hasValidInputs) {
      setPreview({ trading_dates: [], trading_days: null, start_at_ist: null, end_at_ist: null });
      setPreviewError(null);
      setLoading(false);
      return undefined;
    }

    const requestId = reqIdRef.current + 1;
    reqIdRef.current = requestId;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await previewTournamentSchedule(mapSchedulePreviewPayload(settings));
        if (reqIdRef.current !== requestId) return;
        setPreview({
          trading_dates: Array.isArray(res?.trading_dates) ? res.trading_dates : [],
          trading_days: typeof res?.trading_days === "number" ? res.trading_days : null,
          start_at_ist: res?.start_at_ist || null,
          end_at_ist: res?.end_at_ist || null,
        });
        setPreviewError(null);
      } catch (err) {
        if (reqIdRef.current !== requestId) return;
        setPreview({ trading_dates: [], trading_days: null, start_at_ist: null, end_at_ist: null });
        setPreviewError(getErrorMessage(err, "Unable to validate schedule."));
      } finally {
        if (reqIdRef.current === requestId) {
          setLoading(false);
        }
      }
    }, 400);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey]);

  const blockRate = Number(settings.blockPercent) / 100;
  const maxUnblocks = Math.min(100, Math.max(0, Number(settings.maxUnblocks) || 0));
  const thresholds =
    settings.demoBalance &&
    settings.blockPercent &&
    Number.isFinite(blockRate) &&
    blockRate > 0 &&
    blockRate < 1
      ? Array.from({ length: maxUnblocks + 1 }, (_, index) =>
          money(Number(settings.demoBalance) * (1 - blockRate) ** (index + 1))
        )
      : [];

  return (
    <aside className={styles.summary} aria-label="Live summary">
      <div className={styles.summaryTitle}>
        <CalendarDays size={18} aria-hidden="true" />
        <h2>Summary</h2>
        {loading && <Loader2 size={15} className={styles.spinner} aria-label="Checking schedule" />}
      </div>

      <div className={styles.summaryHeader}>
        <strong
          className={
            settings.title.trim()
              ? styles.summaryName
              : `${styles.summaryName} ${styles.summaryNameEmpty}`
          }
        >
          {settings.title.trim() || "Untitled tournament"}
        </strong>
      </div>

      <dl className={styles.summaryList}>
        <div className={styles.summaryItem}>
          <dt>
            Trading days{preview.trading_days !== null ? ` (${preview.trading_days})` : ""}
          </dt>
          <dd>
            {preview.trading_dates.length ? (
              <ul className={styles.dayChipList}>
                {preview.trading_dates.map((day) => (
                  <li key={day} className={styles.dayChip}>
                    {formatTradingDay(day)}
                  </li>
                ))}
              </ul>
            ) : (
              <span className={styles.summaryEmpty}>—</span>
            )}
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>Starts</dt>
          <dd>
            {settings.start ? (
              <div className={styles.scheduleStack}>
                {formatSchedulePair(fromIstInput(settings.start)).map((d, idx) => (
                  <span
                    key={d}
                    className={idx === 0 ? styles.schedulePrimary : styles.scheduleSecondary}
                  >
                    {d}
                  </span>
                ))}
              </div>
            ) : (
              <span className={styles.summaryEmpty}>—</span>
            )}
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>Ends</dt>
          <dd>
            {settings.end ? (
              <div className={styles.scheduleStack}>
                {formatSchedulePair(fromIstInput(settings.end)).map((d, idx) => (
                  <span
                    key={d}
                    className={idx === 0 ? styles.schedulePrimary : styles.scheduleSecondary}
                  >
                    {d}
                  </span>
                ))}
              </div>
            ) : (
              <span className={styles.summaryEmpty}>—</span>
            )}
          </dd>
        </div>

        {previewError && (
          <div className={styles.summaryErrorBox} role="alert">
            {previewError}
          </div>
        )}

        <div className={styles.summaryItem}>
          <dt>Account blocks at</dt>
          <dd>
            {!settings.blockEnabled ? (
              <span className={styles.summaryEmpty}>Off</span>
            ) : thresholds.length ? (
              <div className={styles.thresholdChain}>
                {thresholds.map((amount, index) => (
                  <span key={index} className={styles.thresholdStep}>
                    {index > 0 && (
                      <span className={styles.thresholdArrow} aria-hidden="true">
                        →
                      </span>
                    )}
                    <span className={styles.thresholdChip}>{amount}</span>
                  </span>
                ))}
              </div>
            ) : (
              <span className={styles.summaryEmpty}>—</span>
            )}
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>Score bonus</dt>
          <dd>
            {settings.scoreBonusEnabled
              ? scoreBonusAmount
                ? `On (default +${money(scoreBonusAmount)})`
                : "On"
              : "Off"}
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>Prize selection</dt>
          <dd>
            {isAdminSelectedMode(settings.prizeSelectionMode)
              ? published && Array.isArray(officialList)
                ? officialList.length > 0
                  ? `Selected top ${officialList.length}`
                  : "Selected mode (0 selected)"
                : settings.pinnedUserEmails.length > 0
                  ? `Selected top ${settings.pinnedUserEmails.length}`
                  : "Selected mode (0 selected)"
              : "Ranking by profit"}
          </dd>
        </div>
      </dl>

      <div className={styles.prizeTotal}>
        <span className={styles.prizeTotalLabel}>Total prizes</span>
        <strong className={styles.prizeTotalValue}>
          {money(prizeTotal(settings.prizes))} <span>USDT</span>
        </strong>
      </div>
    </aside>
  );
}

function TournamentEditor({ tournament, initialPins = [], officialList = null }) {
  const router = useRouter();
  const initialForm = useMemo(() => {
    if (!tournament) return { ...defaultSettings };
    return {
      ...mapTournamentToForm(tournament),
      pinnedUserEmails: Array.isArray(initialPins) ? [...initialPins] : [],
    };
  }, [tournament, initialPins]);

  const [settings, setSettings] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [pinChipErrors, setPinChipErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState(null);
  const [savedId, setSavedId] = useState(tournament?.id || null);
  const lastSavedFormRef = useRef(initialForm);
  const submitLockRef = useRef(false);

  const isLive = tournament?.status === "LIVE";
  const published = tournament?.status === "OPEN" || isLive;
  const isSelectedMode = isAdminSelectedMode(settings.prizeSelectionMode);
  const moneyLocked =
    isLive || Boolean(tournament?.money_fields_locked || (tournament?.entries_count ?? 0) > 0);
  const destination = tournament ? `${arenaPath}/${tournament.id}` : arenaPath;

  const pinsChanged = useMemo(() => {
    const prev = lastSavedFormRef.current?.pinnedUserEmails || [];
    const next = settings.pinnedUserEmails || [];
    return JSON.stringify(prev) !== JSON.stringify(next);
  }, [settings.pinnedUserEmails]);

  const hasChanges = useMemo(() => {
    if (!tournament) return true;
    const fieldsChanged =
      Object.keys(mapFormToUpdatePayload(settings, lastSavedFormRef.current, tournament)).length > 0;
    return fieldsChanged || pinsChanged;
  }, [settings, tournament, pinsChanged]);

  function change(name, value) {
    setSettings((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  }

  function focusFirstError() {
    requestAnimationFrame(() => {
      const form = document.getElementById("lunar-arena-editor");
      form?.querySelector('[aria-invalid="true"]:not(:disabled)')?.focus();
    });
  }

  async function save(shouldPublish) {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSaving(true);
    setDialogError(null);

    try {
      let targetId = savedId;

      if (targetId && tournament) {
        const diff = mapFormToUpdatePayload(settings, lastSavedFormRef.current, tournament);
        if (Object.keys(diff).length > 0) {
          await updateTournament(targetId, diff);
          lastSavedFormRef.current = {
            ...lastSavedFormRef.current,
            ...settings,
            pinnedUserEmails: lastSavedFormRef.current.pinnedUserEmails,
          };
        }
        if (pinsChanged) {
          await updatePinnedUsers(targetId, settings.pinnedUserEmails);
          lastSavedFormRef.current = { ...settings };
        } else {
          lastSavedFormRef.current = { ...settings };
        }
      } else if (targetId) {
        const diff = mapFormToUpdatePayload(settings, lastSavedFormRef.current, { status: "DRAFT" });
        if (Object.keys(diff).length > 0) {
          await updateTournament(targetId, diff);
        }
        if (pinsChanged) {
          await updatePinnedUsers(targetId, settings.pinnedUserEmails);
        }
        lastSavedFormRef.current = { ...settings };
      } else {
        const payload = mapFormToCreatePayload(
          isSelectedMode ? settings : { ...settings, pinnedUserEmails: [] }
        );
        const created = await createTournament(payload);
        targetId = created?.id || created?.tournament_id || created?.data?.id;
        if (!targetId) {
          throw new Error("Tournament created but no ID was returned by the server.");
        }
        setSavedId(targetId);
        lastSavedFormRef.current = { ...settings };
      }

      if (shouldPublish && !published) {
        await publishTournament(targetId);
        toast.success("Tournament published");
      } else if (published) {
        toast.success("Tournament updated");
      } else {
        toast.success("Draft saved");
      }

      setConfirming(false);
      router.push(`${arenaPath}/${targetId}`);
    } catch (err) {
      const fieldErrors = mapApiFieldErrors(err?.fieldErrors);
      const message = getErrorMessage(err, "Unable to save tournament.");
      const emailIssues = err?.details?.emails;
      if (Array.isArray(emailIssues) && emailIssues.length > 0) {
        const chipErrMap = {};
        emailIssues.forEach((issue) => {
          if (typeof issue?.index === "number") {
            chipErrMap[issue.index] = issue.message || "Invalid email.";
          }
        });
        setPinChipErrors(chipErrMap);
        if (confirming) setConfirming(false);
        requestAnimationFrame(() => {
          document.getElementById("score-bonus-section")?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        });
      } else if (err?.details?.field === "pinned_user_emails") {
        setErrors((prev) => ({ ...prev, pinnedUserEmails: message }));
        if (confirming) setConfirming(false);
        requestAnimationFrame(() => {
          document.getElementById("score-bonus-section")?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        });
      }
      if (Object.keys(fieldErrors).length) {
        setErrors((prev) => ({ ...prev, ...fieldErrors }));
        if (confirming) setConfirming(false);
        focusFirstError();
      }
      if (confirming) setDialogError(message);
      toast.error(message);
    } finally {
      submitLockRef.current = false;
      setSaving(false);
    }
  }

  function submit(publish) {
    if (saving || submitLockRef.current) return;
    const validation = validateSettings(settings, { isLive, moneyLocked });
    setErrors(validation);
    if (settings.pinnedUserEmails.length > 0) {
      const pinCheck = validatePinEmailsClient(settings.pinnedUserEmails);
      setPinChipErrors(pinCheck.errorsByIndex);
      if (!pinCheck.valid) {
        requestAnimationFrame(() => {
          document.getElementById("score-bonus-section")?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        });
        toast.error(pinCheck.summary || "Please fix pinned user emails.");
        return;
      }
    } else {
      setPinChipErrors({});
    }
    if (Object.keys(validation).length) {
      focusFirstError();
      return;
    }
    if (publish && !published) {
      setDialogError(null);
      setConfirming(true);
    } else {
      save(false);
    }
  }

  function input(name, label, type = "text", options = {}) {
    const shared = {
      id: name,
      value: settings[name],
      disabled: options.disabled || saving,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby":
        [help[name] && `${name}-help`, errors[name] && `${name}-error`]
          .filter(Boolean)
          .join(" ") || undefined,
      onChange: (event) => change(name, event.target.value),
    };
    return (
      <Field name={name} label={label} help={help[name]} error={errors[name]} wide={options.wide}>
        {type === "textarea" ? (
          <textarea {...shared} rows={3} />
        ) : (
          <input {...shared} type={type} step={options.step} />
        )}
      </Field>
    );
  }

  function listEditor(name, type, label, singular, disabled) {
    return (
      <div className={styles.editorList}>
        {settings[name].map((value, index) => {
          const id = `${singular}-${index}`;
          const removeLabel =
            name === "prizes"
              ? `Remove ${ordinal(index + 1)} prize`
              : `Remove holiday ${index + 1}`;
          return (
            <div key={id} className={styles.editorRow}>
              <Field name={id} label={label(index)} error={errors[id]}>
                <input
                  id={id}
                  type={type}
                  step={name === "prizes" ? ".01" : undefined}
                  disabled={disabled || saving}
                  value={value}
                  aria-invalid={errors[id] ? true : undefined}
                  aria-describedby={errors[id] ? `${id}-error` : undefined}
                  onChange={(event) => {
                    change(
                      name,
                      settings[name].map((item, itemIndex) =>
                        itemIndex === index ? event.target.value : item
                      )
                    );
                    setErrors((current) => ({ ...current, [id]: undefined }));
                  }}
                />
              </Field>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={removeLabel}
                disabled={disabled || saving || (name === "prizes" && settings.prizes.length === 1)}
                onClick={() => {
                  change(
                    name,
                    settings[name].filter((_, itemIndex) => index !== itemIndex)
                  );
                  setErrors((current) => {
                    const next = {};
                    const prefix = `${singular}-`;
                    for (const [key, message] of Object.entries(current)) {
                      if (!key.startsWith(prefix)) {
                        next[key] = message;
                        continue;
                      }
                      const errIndex = Number(key.slice(prefix.length));
                      if (errIndex < index) next[key] = message;
                      else if (errIndex > index) next[`${prefix}${errIndex - 1}`] = message;
                    }
                    return next;
                  });
                }}
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          );
        })}
        <button
          className={styles.secondary}
          type="button"
          disabled={disabled || saving}
          onClick={() => change(name, [...settings[name], ""])}
        >
          <Plus size={16} aria-hidden="true" /> {name === "prizes" ? "Add prize" : "Add date"}
        </button>
      </div>
    );
  }

  function prizesEditor(disabled) {
    return (
      <div style={{ display: "grid", gap: 10 }}>
        <div className={styles.prizeSlotsGrid}>
          {settings.prizes.map((value, index) => {
            const id = `prize-${index}`;
            const officialSlot =
              isSelectedMode && published && Array.isArray(officialList)
                ? officialList.find((row) => row.position === index + 1) || null
                : null;
            const assignedEmail = isSelectedMode
              ? published && Array.isArray(officialList)
                ? officialSlot
                  ? officialSlot.email || "Deleted account"
                  : null
                : settings.pinnedUserEmails[index] || null
              : null;
            return (
              <div key={id} className={styles.prizeSlotCard}>
                <div className={styles.prizeSlotInputRow}>
                  <Field name={id} label={`${ordinal(index + 1)} place`} error={errors[id]}>
                    <input
                      id={id}
                      type="number"
                      step=".01"
                      disabled={disabled || saving}
                      value={value}
                      aria-invalid={errors[id] ? true : undefined}
                      aria-describedby={errors[id] ? `${id}-error` : undefined}
                      onChange={(event) => {
                        change(
                          "prizes",
                          settings.prizes.map((item, itemIndex) =>
                            itemIndex === index ? event.target.value : item
                          )
                        );
                        setErrors((current) => ({ ...current, [id]: undefined }));
                      }}
                    />
                  </Field>
                  <button
                    type="button"
                    className={styles.iconButton}
                    aria-label={`Remove ${ordinal(index + 1)} prize`}
                    disabled={disabled || saving || settings.prizes.length === 1}
                    onClick={() => {
                      change(
                        "prizes",
                        settings.prizes.filter((_, itemIndex) => index !== itemIndex)
                      );
                      setErrors((current) => {
                        const next = {};
                        for (const [key, message] of Object.entries(current)) {
                          if (!key.startsWith("prize-")) {
                            next[key] = message;
                            continue;
                          }
                          const errIndex = Number(key.slice("prize-".length));
                          if (errIndex < index) next[key] = message;
                          else if (errIndex > index) next[`prize-${errIndex - 1}`] = message;
                        }
                        return next;
                      });
                    }}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>

                {assignedEmail ? (
                  <div
                    className={
                      isSelectedMode
                        ? styles.prizeSlotEmailSelected
                        : styles.prizeSlotEmailPinned
                    }
                    title={assignedEmail}
                  >
                    {isSelectedMode ? (
                      <Mail size={12} aria-hidden="true" />
                    ) : (
                      <Pin size={12} aria-hidden="true" />
                    )}
                    <span>{assignedEmail}</span>
                  </div>
                ) : (
                  <div className={styles.prizeSlotEmailEmpty}>
                    <span>By ranking</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div>
          <button
            className={styles.secondary}
            type="button"
            disabled={disabled || saving}
            onClick={() => change("prizes", [...settings.prizes, ""])}
          >
            <Plus size={16} aria-hidden="true" /> Add prize
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <BackLink href={destination}>
        {tournament ? "Back to tournament" : "All tournaments"}
      </BackLink>
      <PageHeading
        icon={Trophy}
        title={tournament ? "Edit tournament" : "Create tournament"}
        subtitle={
          isLive
            ? "While live, only title, description, and settle buffer can be changed."
            : "Configure schedule, entry rules, risk blocks, and prize payouts."
        }
      />
      <div className={styles.formLayout}>
        <form
          id="lunar-arena-editor"
          className={styles.form}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit(true);
          }}
        >
          {isLive && (
            <p className={styles.notice}>
              <LockKeyhole size={17} aria-hidden="true" /> This tournament is live. Only title,
              description, and settle buffer minutes can be edited.
            </p>
          )}
          {!isLive && moneyLocked && (
            <p className={styles.notice}>
              <LockKeyhole size={17} aria-hidden="true" /> Locked because users have already
              joined. Entry fee, demo balance, leverage, block rules and prizes are read-only.
            </p>
          )}
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>1</span>
              <h2>Basics</h2>
            </div>
            <div className={styles.formGrid}>
              {input("title", "Title", "text", { wide: true })}
              {input("description", "Description", "textarea", { wide: true })}
              {!tournament && (
                <label
                  className={styles.checkboxRow}
                  htmlFor="autoDistribute"
                  style={{ alignSelf: "start" }}
                >
                  <input
                    id="autoDistribute"
                    type="checkbox"
                    checked={settings.autoDistribute}
                    disabled={saving}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      change("autoDistribute", checked);
                      if (!checked) {
                        setErrors((current) => ({ ...current, settleBufferMinutes: undefined }));
                      }
                    }}
                  />
                  <span>
                    <strong>Auto-distribute prizes</strong>
                    <small style={{ display: "block" }}>
                      Automatically pay prizes after the settle buffer. Turn off to review
                      and approve prize payout manually.
                    </small>
                  </span>
                </label>
              )}
              {settings.autoDistribute &&
                input("settleBufferMinutes", "Settle buffer (minutes)", "number")}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>2</span>
              <h2>Schedule (IST)</h2>
              {isLive && (
                <span className={styles.lockedTag}>
                  <LockKeyhole size={12} aria-hidden="true" /> Locked while live
                </span>
              )}
            </div>
            {!tournament && (
              <label className={styles.checkboxRow} htmlFor="autoSchedule">
                <input
                  id="autoSchedule"
                  type="checkbox"
                  checked={settings.autoSchedule}
                  disabled={saving}
                  onChange={(event) => change("autoSchedule", event.target.checked)}
                />
                <span>
                  <strong>Auto-schedule</strong>
                  <small style={{ display: "block" }}>
                    Automatically start and end at the scheduled times.
                  </small>
                </span>
              </label>
            )}
            <div className={styles.formGrid}>
              {input("entryOpens", "Entries open (IST)", "datetime-local", { disabled: isLive })}
              {input("entryCloses", "Entries close (IST)", "datetime-local", { disabled: isLive })}
              {input("start", "Start (IST)", "datetime-local", { disabled: isLive })}
              {input("end", "End (IST)", "datetime-local", { disabled: isLive })}
            </div>
            <div className={styles.formSubsection}>
              <h3>Holidays (up to 60 dates)</h3>
              {listEditor(
                "holidays",
                "date",
                (index) => `Holiday ${index + 1}`,
                "holiday",
                isLive
              )}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>3</span>
              <h2>Entry</h2>
              {moneyLocked && (
                <span className={styles.lockedTag}>
                  <LockKeyhole size={12} aria-hidden="true" />{" "}
                  {isLive ? "Locked while live" : "Money fields locked"}
                </span>
              )}
            </div>
            <div className={styles.formGrid}>
              {input("entryFee", "Entry fee (USDT)", "number", {
                disabled: moneyLocked,
                step: ".01",
              })}
              <Field
                name="affiliatePercent"
                label="Affiliate commission (%)"
                help={help.affiliatePercent}
                error={errors.affiliatePercent}
              >
                <input
                  id="affiliatePercent"
                  type="number"
                  step=".01"
                  value={settings.affiliatePercent}
                  disabled={moneyLocked || saving}
                  aria-invalid={errors.affiliatePercent ? true : undefined}
                  aria-describedby={
                    [help.affiliatePercent && "affiliatePercent-help", errors.affiliatePercent && "affiliatePercent-error"]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  onChange={(event) => change("affiliatePercent", event.target.value)}
                />
                {Number(settings.entryFee) > 0 && Number(settings.affiliatePercent) > 0 && (
                  <small style={{ color: "var(--chart-accent)", fontWeight: 600 }}>
                    = {money((Number(settings.entryFee) * Number(settings.affiliatePercent)) / 100, true)} USDT per referred participant
                  </small>
                )}
              </Field>
              {input("demoBalance", "Demo balance (USD)", "number", {
                disabled: moneyLocked,
                step: ".01",
              })}
              {input("leverage", "Leverage", "number", { disabled: moneyLocked })}
              {input("minEntries", "Min entries", "number", { disabled: isLive })}
              {input("maxEntries", "Max entries", "number", { disabled: isLive })}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>4</span>
              <h2>Block rules</h2>
              {moneyLocked && (
                <span className={styles.lockedTag}>
                  <LockKeyhole size={12} aria-hidden="true" /> Locked
                </span>
              )}
            </div>
            <label className={styles.checkboxRow} htmlFor="blockEnabled">
              <input
                id="blockEnabled"
                type="checkbox"
                checked={Boolean(settings.blockEnabled)}
                disabled={saving || moneyLocked}
                onChange={(event) => {
                  const enabled = event.target.checked;
                  setSettings((current) => ({
                    ...current,
                    blockEnabled: enabled,
                    blockPercent: "",
                    unblockFee: "",
                    maxUnblocks: "",
                  }));
                  setErrors((current) => ({
                    ...current,
                    blockEnabled: undefined,
                    blockPercent: undefined,
                    unblockFee: undefined,
                    maxUnblocks: undefined,
                  }));
                }}
              />
              <span>
                <strong>Block rule</strong>
                <small style={{ display: "block" }}>
                  {settings.blockEnabled
                    ? "Accounts are blocked when they lose this much of the starting balance."
                    : "No account is blocked in this tournament. An account that loses everything stays in the ranking with its loss."}
                </small>
              </span>
            </label>
            {settings.blockEnabled && (
              <div className={styles.formGrid}>
                {input("blockPercent", "Block at loss of (%)", "number", {
                  disabled: moneyLocked,
                  step: ".01",
                })}
                {input("unblockFee", "Unblock fee (USDT)", "number", {
                  disabled: moneyLocked,
                  step: ".01",
                })}
                {input("maxUnblocks", "Unblocks allowed", "number", { disabled: moneyLocked })}
              </div>
            )}
          </section>
          <section id="score-bonus-section" className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>5</span>
              <h2>Prizes, score bonus and selected users</h2>
              {(moneyLocked || published) && (
                <span className={styles.lockedTag}>
                  <LockKeyhole size={12} aria-hidden="true" />{" "}
                  {published && moneyLocked
                    ? "Settings & prizes locked"
                    : published
                      ? "Settings locked"
                      : "Prizes locked"}
                </span>
              )}
            </div>
            <p className={styles.muted}>
              List highest prize first. You pay these amounts no matter how many people join.
            </p>
            {prizesEditor(moneyLocked)}

            <div className={styles.formSubsection} style={{ display: "grid", gap: 12 }}>
              <label className={styles.checkboxRow} htmlFor="scoreBonusEnabled">
                <input
                  id="scoreBonusEnabled"
                  type="checkbox"
                  checked={Boolean(settings.scoreBonusEnabled)}
                  disabled={saving || published}
                  onChange={(event) => change("scoreBonusEnabled", event.target.checked)}
                />
                <span>
                  <strong>Allow score bonus</strong>
                  <small style={{ display: "block" }}>
                    {published
                      ? "Locked because the tournament is published."
                      : tournament?.score_bonus_amount
                        ? `While the tournament is live, an admin can add a score bonus (default +${money(tournament.score_bonus_amount)}) to the ranking score of an active account (can be applied multiple times). It is not money. Users see it only as part of their profit. Can't be changed after publishing.`
                        : "While the tournament is live, an admin with permission can add a score bonus to the ranking score of an active account (can be applied multiple times). It is not money. Users see it only as part of their profit. Can't be changed after publishing."}
                  </small>
                </span>
              </label>

              <label className={styles.checkboxRow} htmlFor="selectedTopNEnabled">
                <input
                  id="selectedTopNEnabled"
                  type="checkbox"
                  checked={isSelectedMode}
                  disabled={saving || published}
                  onChange={(event) =>
                    change(
                      "prizeSelectionMode",
                      event.target.checked ? "ADMIN_SELECTED_TOP_N" : "RANKING_SCORE"
                    )
                  }
                />
                <span>
                  <strong>Selected users take the first places</strong>
                  <small style={{ display: "block" }}>
                    {published
                      ? "Locked because the tournament is published."
                      : "The users you list below finish in the order you list them: the first gets the 1st place prize, the second the 2nd place prize. Everyone else follows by profit. Can't be changed after publishing."}
                  </small>
                </span>
              </label>
            </div>

            {isSelectedMode && published && (
              <>
                <div className={styles.formSubsection}>
                  <div className={styles.pinnedCardHead}>
                    <h3>Selected users: official places</h3>
                    {Array.isArray(officialList) && (
                      <span className={styles.muted} style={{ fontSize: 12.5 }}>
                        {officialList.length} selected
                      </span>
                    )}
                  </div>
                  <p className={styles.muted} style={{ margin: 0 }}>
                    Fixed when the tournament was published.
                  </p>
                  {Array.isArray(officialList) && officialList.length > 0 ? (
                    <div className={styles.officialList} aria-label="Official selected places">
                      {officialList.map((row) => {
                        const rawPrize =
                          row.position >= 1 && row.position <= settings.prizes.length
                            ? settings.prizes[row.position - 1]
                            : undefined;
                        const prizeNum =
                          rawPrize !== undefined && rawPrize !== null && rawPrize !== ""
                            ? Number(rawPrize)
                            : NaN;
                        const hasPrize = Number.isFinite(prizeNum) && prizeNum > 0;
                        const statusText = !row.entry_id
                          ? "Not joined"
                          : row.entry_status === "PROVISIONING"
                            ? "Account being created"
                            : null;
                        return (
                          <div
                            key={`${row.position}-${row.user_id || row.email || "deleted"}`}
                            className={styles.officialRow}
                          >
                            <span className={styles.selectedPlace}>{ordinal(row.position)} place</span>
                            {hasPrize ? (
                              <span className={styles.selectedPrize}>{money(prizeNum)} USDT</span>
                            ) : (
                              <span className={styles.selectedNoPrize}>no prize</span>
                            )}
                            <span className={styles.selectedEmail}>
                              {row.email || "Deleted account"}
                            </span>
                            <div className={styles.officialStatusGroup}>
                              {statusText ? (
                                <span className={styles.muted} style={{ fontSize: 12.5 }}>
                                  {statusText}
                                </span>
                              ) : (
                                <StatusBadge status={row.entry_status} />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className={styles.muted} style={{ margin: 0, fontSize: 13 }}>
                      No users were selected when published.
                    </p>
                  )}
                </div>

                <div className={styles.formSubsection}>
                  <h3>Pinned users</h3>
                  <PinnedEmailsInput
                    id="pinned-user-lookup"
                    emails={settings.pinnedUserEmails}
                    disabled={saving}
                    locked={false}
                    selectedMode={false}
                    chipErrors={pinChipErrors}
                    onChange={(nextEmails) => {
                      change("pinnedUserEmails", nextEmails);
                      setPinChipErrors({});
                    }}
                  />
                  {errors.pinnedUserEmails && (
                    <small className={styles.error}>{errors.pinnedUserEmails}</small>
                  )}
                </div>
              </>
            )}

            {isSelectedMode && !published && (
              <div className={styles.formSubsection}>
                <h3>Selected users, in order of their place</h3>
                <PinnedEmailsInput
                  id="pinned-user-lookup"
                  emails={settings.pinnedUserEmails}
                  disabled={saving}
                  locked={false}
                  selectedMode={true}
                  prizes={settings.prizes}
                  chipErrors={pinChipErrors}
                  onChange={(nextEmails) => {
                    change("pinnedUserEmails", nextEmails);
                    setPinChipErrors({});
                  }}
                />
                {errors.pinnedUserEmails && (
                  <small className={styles.error}>{errors.pinnedUserEmails}</small>
                )}
              </div>
            )}
          </section>
          <div className={styles.formActions}>
            <Link className={styles.secondary} href={destination}>
              Cancel
            </Link>
            {!published && (
              <button
                className={styles.secondary}
                type="button"
                disabled={saving || (Boolean(tournament) && !hasChanges)}
                title={tournament && !hasChanges ? "No changes to save" : undefined}
                onClick={() => submit(false)}
              >
                {saving && !confirming && (
                  <Loader2 size={15} className={styles.spinner} aria-hidden="true" />
                )}
                Save draft
              </button>
            )}
            <button
              className={styles.primary}
              type="submit"
              disabled={saving || (published && !hasChanges)}
              title={published && !hasChanges ? "No changes to save" : undefined}
              data-arena-focus
            >
              {saving && !confirming && (
                <Loader2 size={15} className={styles.spinner} aria-hidden="true" />
              )}
              {published ? "Save changes" : "Publish"}
            </button>
          </div>
        </form>
        <SchedulePreview
          settings={settings}
          scoreBonusAmount={tournament?.score_bonus_amount ?? null}
          published={published}
          officialList={officialList}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title={`Publish ${settings.title.trim()}?`}
          description="Users will be able to see this tournament."
          onClose={() => {
            if (!saving) setConfirming(false);
          }}
          onConfirm={() => save(true)}
          confirmLabel="Publish tournament"
          submitting={saving}
          error={dialogError}
        >
          <dl className={styles.review}>
            <div>
              <dt>Entries open</dt>
              <dd>{formatDate(fromIstInput(settings.entryOpens))}</dd>
            </div>
            <div>
              <dt>Entries close</dt>
              <dd>{formatDate(fromIstInput(settings.entryCloses))}</dd>
            </div>
            <div>
              <dt>Starts</dt>
              <dd>{formatDate(fromIstInput(settings.start))}</dd>
            </div>
            <div>
              <dt>Ends</dt>
              <dd>{formatDate(fromIstInput(settings.end))}</dd>
            </div>
            <div>
              <dt>Entry fee / demo balance</dt>
              <dd>
                {money(settings.entryFee)} / {money(settings.demoBalance)}
              </dd>
            </div>
            <div>
              <dt>Block rules</dt>
              <dd>
                {settings.blockEnabled
                  ? `${settings.blockPercent}% loss · ${money(settings.unblockFee || 0)} to unblock · ${settings.maxUnblocks || 0} max`
                  : "Off (no account is blocked)"}
              </dd>
            </div>
            <div>
              <dt>Score bonus</dt>
              <dd>
                {settings.scoreBonusEnabled
                  ? tournament?.score_bonus_amount
                    ? `On (default +${money(tournament.score_bonus_amount)}, can't be changed after publishing)`
                    : "On (can't be changed after publishing)"
                  : "Off (can't be changed after publishing)"}
              </dd>
            </div>
            <div>
              <dt>Total prizes</dt>
              <dd>{money(prizeTotal(settings.prizes))}</dd>
            </div>
            {settings.prizes.map((prize, index) => (
              <div key={index}>
                <dt>{ordinal(index + 1)} place</dt>
                <dd>{money(prize)}</dd>
              </div>
            ))}
          </dl>
          {isSelectedMode && settings.pinnedUserEmails.length > 0 && (
            <div style={{ display: "grid", gap: 8, marginTop: 14 }}>
              <strong style={{ fontSize: 13, color: "var(--warning)" }}>
                These users get these places when you publish:
              </strong>
              <ul className={styles.publishLockedList}>
                {settings.pinnedUserEmails.map((email, index) => {
                  const rawPrize = index < settings.prizes.length ? settings.prizes[index] : null;
                  const pNum = rawPrize !== null && rawPrize !== "" ? Number(rawPrize) : NaN;
                  return (
                    <li key={`${email}-${index}`} className={styles.publishLockedRow}>
                      <strong>{ordinal(index + 1)} place</strong>
                      <span>{email}</span>
                      <em>{Number.isFinite(pNum) && pNum > 0 ? `${money(pNum)} USDT` : "no prize"}</em>
                    </li>
                  );
                })}
              </ul>
              <small className={styles.muted}>
                The places can&apos;t be changed afterwards. You can still change the pinned users:
                that only changes the order of the list of accounts.
              </small>
            </div>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

export default function TournamentForm({ id }) {
  const [tournament, setTournament] = useState(null);
  const [initialPins, setInitialPins] = useState([]);
  const [officialList, setOfficialList] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState(null);

  const loadTournament = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [data, pinsData] = await Promise.all([
        getTournamentById(id),
        getPinnedUsers(id).catch(() => null),
      ]);
      setTournament(data);
      const items = Array.isArray(pinsData?.items) ? pinsData.items : [];
      setInitialPins(items.map((item) => item.email).filter(Boolean));
      setOfficialList(Array.isArray(pinsData?.official_list) ? pinsData.official_list : null);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load tournament."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) loadTournament();
  }, [id, loadTournament]);

  if (!id) {
    return <TournamentEditor key="new" tournament={null} />;
  }

  if (loading) {
    return (
      <>
        <BackLink href={`${arenaPath}/${id}`}>Back to tournament</BackLink>
        <div className={styles.skeleton} role="status" aria-label="Loading tournament">
          <div className={styles.skeletonHeader} />
          <div className={styles.skeletonCard}>
            <span />
            <span />
            <span />
            <span />
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <>
        <BackLink href={arenaPath} />
        <ErrorState message={error} onRetry={loadTournament} />
      </>
    );
  }

  if (!tournament || !["DRAFT", "OPEN", "LIVE"].includes(tournament.status)) {
    return (
      <>
        <BackLink href={tournament ? `${arenaPath}/${id}` : arenaPath} />
        <EmptyState
          title={
            tournament
              ? "Editing is closed for this tournament."
              : "Tournament unavailable."
          }
        />
      </>
    );
  }

  return (
    <TournamentEditor
      key={id}
      tournament={tournament}
      initialPins={initialPins}
      officialList={officialList}
    />
  );
}

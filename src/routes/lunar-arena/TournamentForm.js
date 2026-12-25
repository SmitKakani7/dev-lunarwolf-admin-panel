"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, Loader2, LockKeyhole, Plus, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import {
  createTournament,
  getTournamentById,
  previewTournamentSchedule,
  publishTournament,
  updateTournament,
} from "@/api/tournaments";
import {
  BackLink,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Field,
  PageHeading,
} from "./components";
import {
  arenaPath,
  defaultSettings,
  formatDate,
  formatSchedulePair,
  formatTradingDay,
  fromIstInput,
  getErrorMessage,
  mapApiFieldErrors,
  mapFormToCreatePayload,
  mapFormToUpdatePayload,
  mapSchedulePreviewPayload,
  mapTournamentToForm,
  money,
  ordinal,
  prizeTotal,
  validateSettings,
} from "./model";
import styles from "./arena.module.scss";

const help = {
  end: "Must be on a trading day (Mon–Fri, not a holiday) while the market is open. Max 60 trading days.",
  minEntries: "If fewer people join at the start, the tournament is cancelled and everyone is refunded.",
  maxEntries: "Leave empty for no limit.",
  blockPercent: "Trading stops when equity falls by this much (1% to 99%).",
  maxUnblocks: "0 means a blocked account can't continue.",
  settleBufferMinutes: "Minutes between the end of trading and prize payout (0 to 1,440).",
};

function SchedulePreview({ settings }) {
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

  const entryFeeText =
    settings.entryFee !== "" && Number.isFinite(Number(settings.entryFee))
      ? Number(settings.entryFee) === 0
        ? "Free"
        : `${money(settings.entryFee)} USDT`
      : "—";
  const demoBalanceText =
    settings.demoBalance !== "" && Number.isFinite(Number(settings.demoBalance))
      ? money(settings.demoBalance)
      : "—";
  const participantsText = `${settings.minEntries || "—"} – ${
    settings.maxEntries ? settings.maxEntries : "No limit"
  }`;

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
        <span className={styles.summaryModeTag}>
          {settings.autoSchedule ? "Auto-schedule" : "Manual control"}
        </span>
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
          <dt>Details</dt>
          <dd className={styles.summaryMetaGrid}>
            <div>
              <span>Entry fee</span>
              <strong>{entryFeeText}</strong>
            </div>
            <div>
              <span>Demo balance</span>
              <strong>{demoBalanceText}</strong>
            </div>
            <div>
              <span>Leverage</span>
              <strong>{settings.leverage ? `1:${settings.leverage}` : "—"}</strong>
            </div>
            <div>
              <span>Entries</span>
              <strong>{participantsText}</strong>
            </div>
            <div>
              <span>Settle buffer</span>
              <strong>{settings.settleBufferMinutes !== "" ? `${settings.settleBufferMinutes} min` : "—"}</strong>
            </div>
            <div>
              <span>Block rule</span>
              <strong>
                {settings.blockPercent || "—"}% · {money(settings.unblockFee || 0)} · {settings.maxUnblocks || 0} max
              </strong>
            </div>
          </dd>
        </div>

        <div className={styles.summaryItem}>
          <dt>Account blocks at</dt>
          <dd>
            {thresholds.length ? (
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

function TournamentEditor({ tournament }) {
  const router = useRouter();
  const initialForm = useMemo(
    () => (tournament ? mapTournamentToForm(tournament) : { ...defaultSettings }),
    [tournament]
  );

  const [settings, setSettings] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState(null);
  const [savedId, setSavedId] = useState(tournament?.id || null);
  const lastSavedFormRef = useRef(initialForm);
  const submitLockRef = useRef(false);

  const isLive = tournament?.status === "LIVE";
  const published = tournament?.status === "OPEN" || isLive;
  const moneyLocked =
    isLive || Boolean(tournament?.money_fields_locked || (tournament?.entries_count ?? 0) > 0);
  const destination = tournament ? `${arenaPath}/${tournament.id}` : arenaPath;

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
          lastSavedFormRef.current = { ...settings };
        }
      } else if (targetId) {
        const diff = mapFormToUpdatePayload(settings, lastSavedFormRef.current, { status: "DRAFT" });
        if (Object.keys(diff).length > 0) {
          await updateTournament(targetId, diff);
          lastSavedFormRef.current = { ...settings };
        }
      } else {
        const payload = mapFormToCreatePayload(settings);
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
              {input("settleBufferMinutes", "Settle buffer (minutes)", "number")}
              {!tournament && (
                <div className={styles.field}>
                  <label aria-hidden="true" style={{ visibility: "hidden" }}>
                    Schedule mode
                  </label>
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
                </div>
              )}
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
            <div className={styles.formGrid}>
              {input("blockPercent", "Block at loss of (%)", "number", {
                disabled: moneyLocked,
                step: ".01",
              })}
              {input("unblockFee", "Unblock fee (USDT)", "number", {
                disabled: moneyLocked,
                step: ".01",
              })}
              {input("maxUnblocks", "Max unblocks", "number", { disabled: moneyLocked })}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>5</span>
              <h2>Prizes (USDT)</h2>
              {moneyLocked && (
                <span className={styles.lockedTag}>
                  <LockKeyhole size={12} aria-hidden="true" /> Locked
                </span>
              )}
            </div>
            <p className={styles.muted}>
              List highest prize first. You pay these amounts no matter how many people join.
            </p>
            {listEditor(
              "prizes",
              "number",
              (index) => `${ordinal(index + 1)} place`,
              "prize",
              moneyLocked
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
                disabled={saving}
                onClick={() => submit(false)}
              >
                {saving && !confirming && (
                  <Loader2 size={15} className={styles.spinner} aria-hidden="true" />
                )}
                Save draft
              </button>
            )}
            <button className={styles.primary} type="submit" disabled={saving} data-arena-focus>
              {saving && !confirming && (
                <Loader2 size={15} className={styles.spinner} aria-hidden="true" />
              )}
              {published ? "Save changes" : "Publish"}
            </button>
          </div>
        </form>
        <SchedulePreview settings={settings} />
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
                {settings.blockPercent}% loss · {money(settings.unblockFee)} to unblock ·{" "}
                {settings.maxUnblocks} max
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
        </ConfirmDialog>
      )}
    </>
  );
}

export default function TournamentForm({ id }) {
  const [tournament, setTournament] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState(null);

  const loadTournament = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getTournamentById(id);
      setTournament(data);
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

  return <TournamentEditor key={id} tournament={tournament} />;
}

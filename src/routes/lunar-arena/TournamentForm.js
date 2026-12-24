"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarDays, LockKeyhole, Plus, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { useArena } from "./ArenaLayout";
import { BackLink, ConfirmDialog, EmptyState, Field, PageHeading } from "./components";
import { arenaPath, defaultSettings, formatDate, formatScheduleEnd, formatTradingDay, getSchedule, money, ordinal, prizeTotal, validateSettings } from "./model";
import styles from "./arena.module.scss";

const help = {
  tradingDays: "Monday to Friday. Weekends and the holidays you add are skipped.",
  minEntries: "If fewer people join, the tournament is cancelled and everyone is refunded.",
  maxEntries: "Leave empty for no limit.",
  blockPercent: "Trading stops when equity falls by this much.",
  maxUnblocks: "0 means a blocked account can’t continue."
};

function SchedulePreview({ settings }) {
  const { days, end } = getSchedule(settings);
  const blockRate = Number(settings.blockPercent) / 100;
  const thresholds = settings.demoBalance && settings.blockPercent && blockRate > 0 && blockRate <= 1
    ? Array.from({ length: Math.min(100, Math.max(0, Number(settings.maxUnblocks) || 0)) + 1 },
      (_, index) => money(Number(settings.demoBalance) * (1 - blockRate) ** (index + 1)))
    : [];
  return (
    <aside className={styles.summary} aria-label="Live summary">
      <div className={styles.summaryTitle}><CalendarDays size={19} aria-hidden="true" /><h2>Summary</h2></div>
      <strong className={styles.summaryName}>{settings.title.trim() || "Untitled tournament"}</strong>
      <dl className={styles.summaryList}>
        <div><dt>Trading days</dt><dd>{days.length ? <ul>{days.map(day => <li key={day}>{formatTradingDay(day)}</li>)}</ul> : "—"}</dd></div>
        <div><dt>Ends</dt><dd>{end ? formatScheduleEnd(end).map(date => <span key={date}>{date}</span>) : "—"}</dd></div>
        <div><dt>Account blocks at</dt><dd className={styles.thresholdChain}>{thresholds.length ? thresholds.map((amount, index) => (
          <span key={index} className={styles.thresholdStep}>{index > 0 && <span className={styles.thresholdArrow} aria-hidden="true">→</span>}<span>{amount}</span></span>
        )) : "—"}</dd></div>
        <div className={styles.prizeTotal}><dt>Total prizes</dt><dd>{money(prizeTotal(settings))}</dd></div>
      </dl>
    </aside>
  );
}

function TournamentEditor({ tournament }) {
  const { addTournament, updateTournament, audit } = useArena();
  const router = useRouter();
  const [settings, setSettings] = useState(tournament?.settings || defaultSettings);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const locked = Boolean(tournament?.accounts.length);
  const published = tournament?.status === "OPEN";
  const destination = tournament ? arenaPath + "/" + tournament.id : arenaPath;

  function change(name, value) {
    setSettings(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: undefined }));
  }

  function save(status) {
    const clean = { ...settings, title: settings.title.trim(), description: settings.description.trim() };
    const id = tournament?.id || crypto.randomUUID();
    const action = status === "OPEN" && !published ? "Tournament published" : published ? "Tournament updated" : "Draft saved";
    const event = audit(action, clean.title);
    if (tournament) {
      updateTournament(id, current => ({ ...current, settings: clean, status, history: [event, ...current.history] }));
    } else {
      addTournament({ id, settings: clean, status, accounts: [], history: [event] });
    }
    setConfirming(false);
    toast.success(action);
    router.push(arenaPath + "/" + id);
  }

  function submit(publish) {
    const validation = validateSettings(settings, publish || published);
    setErrors(validation);
    if (Object.keys(validation).length) {
      requestAnimationFrame(() => {
        const form = document.getElementById("lunar-arena-editor");
        form?.querySelector('[aria-invalid="true"]:not(:disabled)')?.focus();
      });
      return;
    }
    if (publish && !published) setConfirming(true);
    else save(published ? "OPEN" : "DRAFT");
  }

  function input(name, label, type = "text", options = {}) {
    const shared = {
      id: name, value: settings[name], disabled: options.disabled,
      "aria-invalid": errors[name] ? true : undefined,
      "aria-describedby": [help[name] && name + "-help", errors[name] && name + "-error"].filter(Boolean).join(" ") || undefined,
      onChange: event => change(name, event.target.value)
    };
    return (
      <Field name={name} label={label} help={help[name]} error={errors[name]} wide={options.wide}>
        {type === "textarea" ? <textarea {...shared} rows={3} /> : <input {...shared} type={type} step={options.step} />}
      </Field>
    );
  }

  function listEditor(name, type, label, singular, disabled) {
    return (
      <div className={styles.editorList}>
        {settings[name].map((value, index) => {
          const id = singular + "-" + index;
          const removeLabel = name === "prizes" ? "Remove " + ordinal(index + 1) + " prize" : "Remove holiday " + (index + 1);
          return (
            <div key={id} className={styles.editorRow}>
              <Field name={id} label={label(index)} error={errors[id]}>
                <input id={id} type={type} step={name === "prizes" ? ".01" : undefined} disabled={disabled} value={value}
                  aria-invalid={errors[id] ? true : undefined} aria-describedby={errors[id] ? id + "-error" : undefined}
                  onChange={event => {
                    change(name, settings[name].map((item, itemIndex) => itemIndex === index ? event.target.value : item));
                    setErrors(current => ({ ...current, [id]: undefined }));
                  }} />
              </Field>
              <button type="button" className={styles.iconButton} aria-label={removeLabel} disabled={disabled || (name === "prizes" && settings.prizes.length === 1)}
                onClick={() => {
                  change(name, settings[name].filter((_, itemIndex) => index !== itemIndex));
                  setErrors(current => {
                    const next = {};
                    const prefix = singular + "-";
                    for (const [key, message] of Object.entries(current)) {
                      if (!key.startsWith(prefix)) {
                        next[key] = message;
                        continue;
                      }
                      const errIndex = Number(key.slice(prefix.length));
                      if (errIndex < index) next[key] = message;
                      else if (errIndex > index) next[prefix + (errIndex - 1)] = message;
                    }
                    return next;
                  });
                }}><X size={17} aria-hidden="true" /></button>
            </div>
          );
        })}
        <button className={styles.secondary} type="button" disabled={disabled} onClick={() => change(name, [...settings[name], ""])}>
          <Plus size={16} aria-hidden="true" /> {name === "prizes" ? "Add prize" : "Add date"}
        </button>
      </div>
    );
  }

  return (
    <>
      <BackLink href={destination}>{tournament ? "Back to tournament" : "All tournaments"}</BackLink>
      <PageHeading
        icon={Trophy}
        title={tournament ? "Edit tournament" : "Create tournament"}
        subtitle="Configure schedule, entry rules, risk blocks, and prize payouts."
        preview
      />
      <div className={styles.formLayout}>
        <form id="lunar-arena-editor" className={styles.form} noValidate onSubmit={event => { event.preventDefault(); submit(true); }}>
          {locked && <p className={styles.notice}><LockKeyhole size={17} aria-hidden="true" /> Locked because users have already joined. Entry fee, demo balance, block rules and prizes are read-only.</p>}
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}><span className={styles.stepBadge}>1</span><h2>Basics</h2></div>
            <div className={styles.formGrid}>
              {input("title", "Title", "text", { wide: true })}
              {input("description", "Description", "textarea", { wide: true })}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}><span className={styles.stepBadge}>2</span><h2>Schedule (UTC)</h2></div>
            <div className={styles.formGrid}>
              {input("entryOpens", "Entries open", "datetime-local")}
              {input("entryCloses", "Entries close", "datetime-local")}
              {input("start", "Start", "datetime-local")}
              {input("dailyEnd", "Daily end time", "time")}
              {input("tradingDays", "Market-open days", "number")}
            </div>
            <div className={styles.formSubsection}><h3>Holidays</h3>{listEditor("holidays", "date", index => "Holiday " + (index + 1), "holiday")}</div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>3</span><h2>Entry</h2>
              {locked && <span className={styles.lockedTag}><LockKeyhole size={12} aria-hidden="true" /> Partially locked</span>}
            </div>
            <div className={styles.formGrid}>
              {input("entryFee", "Entry fee (USD)", "number", { disabled: locked, step: ".01" })}
              {input("demoBalance", "Demo balance (USD)", "number", { disabled: locked, step: ".01" })}
              {input("leverage", "Leverage", "number")}
              {input("minEntries", "Min entries", "number")}
              {input("maxEntries", "Max entries", "number")}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>4</span><h2>Block rules</h2>
              {locked && <span className={styles.lockedTag}><LockKeyhole size={12} aria-hidden="true" /> Locked</span>}
            </div>
            <div className={styles.formGrid}>
              {input("blockPercent", "Block at loss of (%)", "number", { disabled: locked, step: ".01" })}
              {input("unblockFee", "Unblock fee (USD)", "number", { disabled: locked, step: ".01" })}
              {input("maxUnblocks", "Max unblocks", "number", { disabled: locked })}
            </div>
          </section>
          <section className={styles.formSection}>
            <div className={styles.sectionTitle}>
              <span className={styles.stepBadge}>5</span><h2>Prizes (USD)</h2>
              {locked && <span className={styles.lockedTag}><LockKeyhole size={12} aria-hidden="true" /> Locked</span>}
            </div>
            <p className={styles.muted}>You pay these amounts no matter how many people join.</p>
            {listEditor("prizes", "number", index => ordinal(index + 1) + " place", "prize", locked)}
          </section>
          <div className={styles.formActions}>
            <Link className={styles.secondary} href={destination}>Cancel</Link>
            {!published && <button className={styles.secondary} type="button" onClick={() => submit(false)}>Save draft</button>}
            <button className={styles.primary} type="submit" data-arena-focus>{published ? "Save changes" : "Publish"}</button>
          </div>
        </form>
        <SchedulePreview settings={settings} />
      </div>
      {confirming && (
        <ConfirmDialog title={"Publish " + settings.title.trim() + "?"} description="Users will be able to see this tournament. (Preview mode saves to this browser tab only.)" onClose={() => setConfirming(false)}
          onConfirm={() => save("OPEN")} confirmLabel="Publish tournament">
          <dl className={styles.review}>
            <div><dt>Entries open (IST)</dt><dd>{formatDate(settings.entryOpens + "Z")}</dd></div>
            <div><dt>Entries close (IST)</dt><dd>{formatDate(settings.entryCloses + "Z")}</dd></div>
            <div><dt>Starts (IST)</dt><dd>{formatDate(settings.start + "Z")}</dd></div>
            <div><dt>Ends (IST)</dt><dd>{formatDate(getSchedule(settings).end)}</dd></div>
            <div><dt>Entry fee / demo balance</dt><dd>{money(settings.entryFee)} / {money(settings.demoBalance)}</dd></div>
            <div><dt>Block rules</dt><dd>{settings.blockPercent}% loss · {money(settings.unblockFee)} to unblock · {settings.maxUnblocks} max</dd></div>
            <div><dt>Total prizes</dt><dd>{money(prizeTotal(settings))}</dd></div>
            {settings.prizes.map((prize, index) => <div key={index}><dt>{ordinal(index + 1)} place</dt><dd>{money(prize)}</dd></div>)}
          </dl>
        </ConfirmDialog>
      )}
    </>
  );
}

export default function TournamentForm({ id }) {
  const { tournaments } = useArena();
  const tournament = tournaments.find(item => item.id === id);
  if (id && (!tournament || !["DRAFT", "OPEN"].includes(tournament.status))) {
    return <><BackLink href={tournament ? arenaPath + "/" + id : arenaPath} /><EmptyState title={tournament ? "Editing is closed for this tournament." : "Tournament unavailable."} /></>;
  }
  return <TournamentEditor key={id || "new"} tournament={tournament} />;
}

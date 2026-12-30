"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Bot,
  Save,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { getConfig, updateConfig } from "@/services/telegramAdminApi";
import { stripLeadingAt } from "../utils";
import styles from "../telegramControl.module.scss";

function mapConfigToForm(cfg) {
  return {
    enabled: Boolean(cfg?.enabled),
    bot_username: stripLeadingAt(cfg?.bot_username || ""),
    bot_token: "",
    team_chat_id: String(cfg?.team_chat_id ?? ""),
    cooldown_seconds: Number(cfg?.cooldown_seconds ?? 0),
    fallback_mode: cfg?.fallback_mode === "ephemeral_nudge" ? "ephemeral_nudge" : "silent",
    nudge_delete_seconds: Number(cfg?.nudge_delete_seconds ?? 30),
  };
}

export default function BotSettingsTab({ onStatsChange, onForbidden }) {
  const [configMeta, setConfigMeta] = useState(null);
  const [initialForm, setInitialForm] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveFeedback, setSaveFeedback] = useState(null);

  const [showAssistantToken, setShowAssistantToken] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      setLoading(true);
      setLoadError("");
      const cfg = await getConfig();
      const mapped = mapConfigToForm(cfg);
      setConfigMeta(cfg);
      setInitialForm(mapped);
      setForm(mapped);
      setErrors({});
    } catch (err) {
      if (err?.status === 403) {
        onForbidden?.(err.message);
        return;
      }
      setLoadError(err?.message || "Failed to load bot settings.");
    } finally {
      setLoading(false);
    }
  }, [onForbidden]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: "" }));
    if (saveFeedback) setSaveFeedback(null);
  };

  const validate = () => {
    const next = {};
    const rawCooldown = String(form.cooldown_seconds ?? "").trim();
    const cooldown = Number(rawCooldown);
    if (
      rawCooldown === "" ||
      Number.isNaN(cooldown) ||
      !Number.isInteger(cooldown) ||
      cooldown < 0 ||
      cooldown > 3600
    ) {
      next.cooldown_seconds = "Cooldown must be a whole number between 0 and 3600 seconds.";
    }

    if (form.fallback_mode === "ephemeral_nudge") {
      const rawNudge = String(form.nudge_delete_seconds ?? "").trim();
      const nudgeSec = Number(rawNudge);
      if (
        rawNudge === "" ||
        Number.isNaN(nudgeSec) ||
        !Number.isInteger(nudgeSec) ||
        nudgeSec < 5 ||
        nudgeSec > 300
      ) {
        next.nudge_delete_seconds = "Nudge delete time must be a whole number between 5 and 300 seconds.";
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildDiffPayload = () => {
    const payload = {};
    if (!form || !initialForm) return payload;

    const cleanBotUsername = stripLeadingAt(form.bot_username);
    const cleanTeamChatId = String(form.team_chat_id ?? "").trim();
    const cooldown = Number(form.cooldown_seconds);
    const nudgeSec = Number(form.nudge_delete_seconds);

    if (form.enabled !== initialForm.enabled) payload.enabled = Boolean(form.enabled);
    if (cleanBotUsername !== initialForm.bot_username) payload.bot_username = cleanBotUsername;
    if (cleanTeamChatId !== initialForm.team_chat_id) payload.team_chat_id = cleanTeamChatId;
    if (cooldown !== initialForm.cooldown_seconds) payload.cooldown_seconds = cooldown;
    if (form.fallback_mode !== initialForm.fallback_mode) payload.fallback_mode = form.fallback_mode;
    if (nudgeSec !== initialForm.nudge_delete_seconds) payload.nudge_delete_seconds = nudgeSec;

    // Send replacement token only when entered.
    const cleanToken = form.bot_token.trim();
    if (cleanToken) payload.bot_token = cleanToken;

    return payload;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form || saving) return;

    if (!validate()) {
      setSaveFeedback({ ok: false, message: "Please fix the highlighted errors." });
      return;
    }

    const diff = buildDiffPayload();
    if (Object.keys(diff).length === 0) {
      setSaveFeedback({ ok: true, message: "No changes to save." });
      return;
    }

    try {
      setSaving(true);
      setSaveFeedback(null);
      const updated = await updateConfig(diff);

      if (updated && typeof updated === "object" && "enabled" in updated) {
        const mapped = mapConfigToForm(updated);
        setConfigMeta(updated);
        setInitialForm(mapped);
        setForm(mapped);
      } else {
        await loadConfig();
      }

      setSaveFeedback({ ok: true, message: "Settings saved." });
      toast.success("Settings saved.");
      onStatsChange?.();
    } catch (err) {
      if (err?.status === 403) {
        onForbidden?.(err.message);
        return;
      }
      const msg = err?.message || "Failed to save settings.";
      setSaveFeedback({ ok: false, message: msg });
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.panel}>
        <div className={styles.skeleton} style={{ height: 24, width: "30%", marginBottom: 16 }} />
        <div className={styles.formGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className={styles.skeleton} style={{ height: 64 }} />
          ))}
        </div>
      </div>
    );
  }

  if (loadError && !form) {
    return (
      <div className={styles.panel}>
        <div className={styles.errorBanner} style={{ marginBottom: 12 }}>
          <AlertCircle size={16} />
          <span>{loadError}</span>
        </div>
        <button type="button" className={styles.secondaryBtn} onClick={loadConfig}>
          <RefreshCw size={14} />
          Retry
        </button>
      </div>
    );
  }

  const nudgeDisabled = form?.fallback_mode !== "ephemeral_nudge";

  return (
    <form onSubmit={handleSave} noValidate className={styles.contentWrap}>
      {/* Assistant Bot Card */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h3>
              <Bot size={17} color="var(--primary)" />
              Assistant Bot
            </h3>
            <p>Primary support and escalation bot configuration.</p>
          </div>
          <span
            className={`${styles.badge} ${form?.enabled ? styles.badgeSuccess : styles.badgeNeutral}`}
          >
            {form?.enabled ? "Enabled" : "Disabled"}
          </span>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.fullWidth}>
            <div className={styles.switchRow}>
              <div className={styles.switchInfo}>
                <strong>Enable Assistant Bot</strong>
                <span>Turn the Telegram assistant bot on or off.</span>
              </div>
              <label className={styles.toggle}>
                <input
                  type="checkbox"
                  checked={Boolean(form?.enabled)}
                  disabled={saving}
                  onChange={(e) => setField("enabled", e.target.checked)}
                />
                <span />
              </label>
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="tg-bot-username">Bot Username</label>
            <input
              id="tg-bot-username"
              type="text"
              className={styles.textInput}
              placeholder="LunarWolfAssistantBot"
              value={form?.bot_username || ""}
              disabled={saving}
              onChange={(e) => setField("bot_username", stripLeadingAt(e.target.value))}
            />
            <span className={styles.fieldHint}>Leading @ is removed automatically.</span>
          </div>

          <div className={styles.field}>
            <label htmlFor="tg-team-chat-id">Team Chat ID</label>
            <input
              id="tg-team-chat-id"
              type="text"
              className={`${styles.textInput} ${styles.mono}`}
              placeholder="-100..."
              value={form?.team_chat_id || ""}
              disabled={saving}
              onChange={(e) => setField("team_chat_id", e.target.value.trimStart())}
            />
            <span className={styles.fieldHint}>Support group chat ID for escalations.</span>
          </div>

          <div className={`${styles.field} ${styles.fullWidth}`}>
            <div className={styles.tokenRow}>
              <label htmlFor="tg-bot-token">Bot Token</label>
              <span
                className={`${styles.badge} ${
                  configMeta?.bot_token_configured ? styles.badgeSuccess : styles.badgeWarning
                }`}
              >
                {configMeta?.bot_token_configured ? "Configured" : "Not configured"}
              </span>
              {configMeta?.bot_token_masked && (
                <span className={`${styles.mono} ${styles.userSecondary}`}>
                  Current: {configMeta.bot_token_masked}
                </span>
              )}
            </div>
            <div className={styles.passwordWrap}>
              <input
                id="tg-bot-token"
                type={showAssistantToken ? "text" : "password"}
                autoComplete="new-password"
                className={styles.textInput}
                placeholder="Leave blank to keep existing token"
                value={form?.bot_token || ""}
                disabled={saving}
                onChange={(e) => setField("bot_token", e.target.value.replace(/\s/g, ""))}
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowAssistantToken((v) => !v)}
                aria-label={showAssistantToken ? "Hide token" : "Show token"}
              >
                {showAssistantToken ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <span className={styles.fieldHint}>
              Sent only when a replacement token is entered. Cleared after save.
            </span>
          </div>

          <div className={styles.field}>
            <label htmlFor="tg-cooldown-seconds">Cooldown Seconds (0-3600)</label>
            <input
              id="tg-cooldown-seconds"
              type="number"
              min={0}
              max={3600}
              className={styles.textInput}
              value={form?.cooldown_seconds ?? 0}
              disabled={saving}
              onChange={(e) => setField("cooldown_seconds", e.target.value)}
            />
            {errors.cooldown_seconds && (
              <span className={styles.fieldError}>{errors.cooldown_seconds}</span>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="tg-fallback-mode">Fallback Mode</label>
            <select
              id="tg-fallback-mode"
              className={styles.select}
              style={{ height: 40 }}
              value={form?.fallback_mode || "silent"}
              disabled={saving}
              onChange={(e) => setField("fallback_mode", e.target.value)}
            >
              <option value="silent">silent</option>
              <option value="ephemeral_nudge">ephemeral_nudge</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="tg-nudge-seconds">Nudge Delete Seconds (5-300)</label>
            <input
              id="tg-nudge-seconds"
              type="number"
              min={5}
              max={300}
              className={styles.textInput}
              value={form?.nudge_delete_seconds ?? 30}
              disabled={saving || nudgeDisabled}
              onChange={(e) => setField("nudge_delete_seconds", e.target.value)}
            />
            {errors.nudge_delete_seconds ? (
              <span className={styles.fieldError}>{errors.nudge_delete_seconds}</span>
            ) : (
              <span className={styles.fieldHint}>
                {nudgeDisabled
                  ? "Active only when fallback mode is ephemeral_nudge."
                  : "Seconds before deleting the ephemeral nudge message."}
              </span>
            )}
          </div>
        </div>

        <div className={styles.formFooter}>
          {saveFeedback && (
            <span
              className={`${styles.badge} ${
                saveFeedback.ok ? styles.badgeSuccess : styles.badgeDanger
              }`}
              style={{ marginRight: "auto" }}
            >
              {saveFeedback.ok ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
              {saveFeedback.message}
            </span>
          )}
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              setForm(initialForm);
              setErrors({});
              setSaveFeedback(null);
            }}
            disabled={saving}
          >
            Reset
          </button>
          <button type="submit" className={styles.primaryBtn} disabled={saving}>
            <Save size={14} />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </div>
    </form>
  );
}

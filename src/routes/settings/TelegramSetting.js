"use client";

import React, { useState, useEffect, useCallback } from "react";
import { getSettings, updateTelegramSettings } from "@/api/settings";
import Input from "@/components/input";
import Button from "@/components/button";
import { toast } from "sonner";
import styles from "./settings.module.scss";

export default function TelegramSetting() {
  const [enabled, setEnabled] = useState(false);
  const [botUsername, setBotUsername] = useState("");
  const [channelId, setChannelId] = useState("");
  const [botToken, setBotToken] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // Fetch current settings (/api/v1/admin/settings)
  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getSettings();
      const data = res.data?.data || res.data || {};

      const isEnabled =
        String(data.telegram_signals_enabled).trim().toLowerCase() === "true" ||
        data.telegram_signals_enabled === true;

      setEnabled(isEnabled);
      setBotUsername(data.telegram_bot_username || "");
      setChannelId(data.telegram_general_channel_id || "");
      setBotToken(data.telegram_bot_token || "");
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const validate = () => {
    const errs = {};
    if (!botUsername.trim()) errs.botUsername = "Bot username is required.";
    if (!channelId.trim()) errs.channelId = "General channel ID is required.";
    if (!botToken.trim()) errs.botToken = "Bot token is required.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fill in all required fields.");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        telegram_signals_enabled: Boolean(enabled),
        telegram_bot_username: botUsername.trim(),
        telegram_general_channel_id: channelId.trim(),
        telegram_bot_token: botToken.trim(),
      };

      const res = await updateTelegramSettings(payload);
      toast.success(res.data?.message || "Settings updated successfully!");

      const data = res.data?.data || res.data || {};
      if (data.telegram_signals_enabled !== undefined) {
        setEnabled(
          String(data.telegram_signals_enabled).trim().toLowerCase() === "true" ||
            data.telegram_signals_enabled === true
        );
      }
      if (data.telegram_bot_username !== undefined) setBotUsername(data.telegram_bot_username);
      if (data.telegram_general_channel_id !== undefined) setChannelId(data.telegram_general_channel_id);
      if (data.telegram_bot_token !== undefined) setBotToken(data.telegram_bot_token);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to update settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.settingsCard}>
        <div className={styles.skeletonBlock} style={{ width: "35%", height: 24 }} />
        <div className={styles.skeletonBlock} style={{ width: "60%", height: 16, marginTop: 8, marginBottom: 32 }} />
        <div className={styles.formGrid}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i}>
              <div className={styles.skeletonBlock} style={{ width: "40%", height: 14 }} />
              <div className={styles.skeletonBlock} style={{ width: "100%", height: 44, marginTop: 8 }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.settingsCard}>
      <div className={styles.settingsHeader}>
        <div className={styles.settingsHeaderTop}>
          <div>
            <h3>Telegram Settings</h3>
            <p>Configure Telegram bot credentials and automated signals broadcast status.</p>
          </div>

          <span className={enabled ? styles.statusBadgeActive : styles.statusBadgeDisabled}>
            {enabled ? "● Signals Active" : "○ Signals Disabled"}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className={styles.settingsForm}>
        {/* Global Kill-Switch */}
        <div className={styles.killSwitchBanner}>
          <div className={styles.killSwitchInfo}>
            <strong>Global Telegram Signals Kill-Switch</strong>
            <span>Toggle ON/OFF to enable or disable automated trade signal notifications globally.</span>
          </div>
          <label className={styles.toggleSwitch} title={enabled ? "Turn OFF signals" : "Turn ON signals"}>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
            />
            <span className={styles.slider} />
          </label>
        </div>

        <div className={styles.sectionHeader}>
          <h4>Bot Credentials & Routing</h4>
          <p>Configure your Telegram bot token, username, and general broadcast channel.</p>
        </div>

        <div className={styles.formGrid}>
          <div className={styles.formField}>
            <Input
              label="Bot Username *"
              placeholder="e.g. LunarWolfSignalBot"
              value={botUsername}
              onChange={(e) => {
                setBotUsername(e.target.value.trimStart());
                if (errors.botUsername) setErrors((prev) => ({ ...prev, botUsername: null }));
              }}
              error={errors.botUsername}
            />
            <span className={styles.fieldDescription}>
              The username of your Telegram bot (without @).
            </span>
          </div>

          <div className={styles.formField}>
            <Input
              label="General Channel ID *"
              placeholder="e.g. @LunarWolfGeneralTest"
              value={channelId}
              onChange={(e) => {
                setChannelId(e.target.value.trimStart());
                if (errors.channelId) setErrors((prev) => ({ ...prev, channelId: null }));
              }}
              error={errors.channelId}
            />
            <span className={styles.fieldDescription}>
              Telegram channel handle (e.g. @LunarWolfGeneralTest) or channel ID.
            </span>
          </div>

          <div className={`${styles.formField} ${styles.fullWidthField}`}>
            <Input
              label="Telegram Bot Token *"
              placeholder="e.g. 8871130323:AAHboFBomPSX5LOZ9KAWKFHfRjJgQvS7Iy8"
              value={botToken}
              onChange={(e) => {
                setBotToken(e.target.value.trimStart());
                if (errors.botToken) setErrors((prev) => ({ ...prev, botToken: null }));
              }}
              error={errors.botToken}
            />
            <span className={styles.fieldDescription}>
              HTTP API authentication token obtained from @BotFather.
            </span>
          </div>
        </div>

        <div className={styles.formActions}>
          <Button type="submit" text="Update Settings" isLoading={saving} disabled={saving} />
        </div>
      </form>
    </div>
  );
}

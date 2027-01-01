"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Send,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
  RotateCcw,
  History,
} from "lucide-react";
import { toast } from "sonner";
import {
  getChannelPostOptions,
  createChannelPost,
  listChannelPosts,
} from "@/services/telegramAdminApi";
import {
  CHANNEL_POST_MAX_LENGTH,
  CHANNEL_POST_HISTORY_LIMIT,
  countCodePoints,
  parseRetryAfterSeconds,
  formatWaitDuration,
  isChannelConfigError,
} from "../utils";
import {
  ChannelPostConfirmDialog,
  ReplaceDraftDialog,
} from "./ChannelPostConfirmDialog";
import ChannelPostHistory from "./ChannelPostHistory";
import styles from "../telegramControl.module.scss";

function createIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  throw new Error("Secure random UUID generation is unavailable in this browser.");
}

export default function ChannelPostsTab() {
  const [forbiddenMessage, setForbiddenMessage] = useState("");

  // Options state
  const [options, setOptions] = useState({
    bot_configured: true,
    channels: [],
    templates: [],
  });
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  // Composer draft state
  const [channelSlug, setChannelSlug] = useState("");
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("");
  const [message, setMessage] = useState("");
  const [baselineMessage, setBaselineMessage] = useState("");
  const [messageTouched, setMessageTouched] = useState(false);

  // Dialog & focus restoration state
  const [pendingTemplateSwitch, setPendingTemplateSwitch] = useState(null);
  const [reviewAttempt, setReviewAttempt] = useState(null);
  const [reviewError, setReviewError] = useState("");
  const reviewBtnRef = useRef(null);
  const templateTriggerRef = useRef(null);

  // Submission, feedback & rate-limit state
  const [submitting, setSubmitting] = useState(false);
  const inFlightRef = useRef(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'info'|'warning'|'error', text, detail? }
  const [unresolvedAttempt, setUnresolvedAttempt] = useState(null);
  const [retryUntilMs, setRetryUntilMs] = useState(0);
  const [retryRemainingSeconds, setRetryRemainingSeconds] = useState(0);

  // History state
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyOffset, setHistoryOffset] = useState(0);

  const handleForbidden = useCallback((msg) => {
    setForbiddenMessage(
      msg || "You do not have permission to post to Telegram channels."
    );
    setReviewAttempt(null);
    setPendingTemplateSwitch(null);
  }, []);

  const channelSlugRef = useRef("");
  channelSlugRef.current = channelSlug;

  const loadOptions = useCallback(
    async ({ notifyOnSelectionReset = false } = {}) => {
      try {
        setOptionsLoading(true);
        setOptionsError("");
        const data = await getChannelPostOptions();
        const channels = Array.isArray(data?.channels) ? data.channels : [];
        const templates = Array.isArray(data?.templates) ? data.templates : [];
        const botConfigured = Boolean(data?.bot_configured);

        setOptions({
          bot_configured: botConfigured,
          channels,
          templates,
        });
        setOptionsLoaded(true);

        const currentSlug = channelSlugRef.current;
        if (currentSlug) {
          const match = channels.find((c) => c.slug === currentSlug);
          if (!match || !match.available) {
            setChannelSlug("");
            if (notifyOnSelectionReset) {
              setFeedback({
                type: "warning",
                text: "Channel availability changed. Please select an available channel and review your post again.",
              });
            }
          }
        }

        setSelectedTemplateKey((prevKey) => {
          if (prevKey && templates.some((t) => t.key === prevKey)) return prevKey;
          const blankTemplate = templates.find((t) => !String(t?.message ?? "").trim());
          return blankTemplate?.key || "";
        });
      } catch (err) {
        if (err?.status === 403) {
          handleForbidden(err.message);
          return;
        }
        setOptionsError(err?.message || "Failed to load channel post options.");
      } finally {
        setOptionsLoading(false);
      }
    },
    [handleForbidden]
  );

  const loadHistory = useCallback(
    async (nextOffset = 0) => {
      try {
        setHistoryLoading(true);
        setHistoryError("");
        const data = await listChannelPosts({
          limit: CHANNEL_POST_HISTORY_LIMIT,
          offset: nextOffset,
        });
        setHistoryItems(Array.isArray(data) ? data : []);
        setHistoryOffset(nextOffset);
      } catch (err) {
        if (err?.status === 403) {
          handleForbidden(err.message);
          return;
        }
        setHistoryError(err?.message || "Failed to load channel post history.");
      } finally {
        setHistoryLoading(false);
      }
    },
    [handleForbidden]
  );

  useEffect(() => {
    loadOptions();
    loadHistory(0);
  }, [loadOptions, loadHistory]);

  // Live countdown when rate-limited (429)
  useEffect(() => {
    if (!retryUntilMs) {
      setRetryRemainingSeconds(0);
      return undefined;
    }

    const updateRemaining = () => {
      const remaining = Math.ceil((retryUntilMs - Date.now()) / 1000);
      if (remaining <= 0) {
        setRetryRemainingSeconds(0);
        setRetryUntilMs(0);
      } else {
        setRetryRemainingSeconds(remaining);
      }
    };

    updateRemaining();
    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [retryUntilMs]);

  const channelNameBySlug = useMemo(() => {
    const map = {};
    options.channels.forEach((ch) => {
      if (ch?.slug) map[ch.slug] = ch.name || ch.slug;
    });
    return map;
  }, [options.channels]);

  const templateLabelByKey = useMemo(() => {
    const map = {};
    options.templates.forEach((tpl) => {
      if (tpl?.key) map[tpl.key] = tpl.label || tpl.key;
    });
    return map;
  }, [options.templates]);

  const selectedChannel = useMemo(
    () => options.channels.find((ch) => ch.slug === channelSlug) || null,
    [options.channels, channelSlug]
  );

  const selectedTemplate = useMemo(
    () => options.templates.find((tpl) => tpl.key === selectedTemplateKey) || null,
    [options.templates, selectedTemplateKey]
  );

  const anyChannelAvailable = useMemo(
    () => options.channels.some((ch) => Boolean(ch.available)),
    [options.channels]
  );

  const needsSetup =
    optionsLoaded && (!options.bot_configured || !anyChannelAvailable);

  const codePointCount = useMemo(() => countCodePoints(message), [message]);
  const isBlank = message.trim().length === 0;
  const isOverLimit = codePointCount > CHANNEL_POST_MAX_LENGTH;
  const isDraftEdited = message.length > 0 && message !== baselineMessage;

  let messageValidationError = "";
  if (isOverLimit) {
    messageValidationError = `Message exceeds ${CHANNEL_POST_MAX_LENGTH.toLocaleString()} characters (${codePointCount.toLocaleString()} entered).`;
  } else if (messageTouched && isBlank) {
    messageValidationError = "Enter a message before reviewing your post.";
  }

  const canReview =
    !forbiddenMessage &&
    optionsLoaded &&
    options.bot_configured &&
    Boolean(selectedChannel?.available) &&
    !isBlank &&
    !isOverLimit &&
    !submitting &&
    retryRemainingSeconds <= 0;

  const applyTemplate = (template) => {
    const nextMessage = typeof template?.message === "string" ? template.message : "";
    setSelectedTemplateKey(template?.key || "");
    setMessage(nextMessage);
    setBaselineMessage(nextMessage);
    setMessageTouched(false);
    setReviewError("");
  };

  const handleTemplateSelect = (template, buttonEl) => {
    if (!template || submitting) return;
    templateTriggerRef.current = buttonEl || null;

    if (template.key === selectedTemplateKey) return;

    const nextMessage = typeof template.message === "string" ? template.message : "";
    if (isDraftEdited && nextMessage !== message) {
      setPendingTemplateSwitch(template);
      return;
    }

    applyTemplate(template);
  };

  const handleConfirmTemplateSwitch = () => {
    if (pendingTemplateSwitch) {
      applyTemplate(pendingTemplateSwitch);
    }
    setPendingTemplateSwitch(null);
  };

  const handleOpenReview = () => {
    setMessageTouched(true);
    if (!canReview) return;

    let idempotencyKey = "";
    try {
      idempotencyKey = createIdempotencyKey();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Unable to prepare this submission.",
      });
      return;
    }

    setReviewError("");
    setReviewAttempt({
      idempotencyKey,
      channelName: selectedChannel.name || selectedChannel.slug,
      templateLabel: selectedTemplate?.label || selectedTemplateKey || "",
      payload: {
        channel_slug: selectedChannel.slug,
        template_key: selectedTemplateKey || "",
        message,
      },
    });
  };

  const submitAttempt = async (attempt) => {
    if (!attempt || inFlightRef.current || forbiddenMessage) return;

    inFlightRef.current = true;
    setSubmitting(true);
    setReviewError("");
    setFeedback({
      type: "info",
      text: `Posting to ${attempt.channelName}...`,
    });

    try {
      const result = await createChannelPost(attempt.payload, attempt.idempotencyKey);
      const record = result?.data || {};
      const recordStatus = String(record?.status || "").toLowerCase();
      const recordCode = String(record?.code || "").toUpperCase();

      if (recordCode === "TELEGRAM_POST_UNCONFIRMED" || recordStatus === "unconfirmed") {
        const msg = "Check the Telegram channel before trying again.";
        setReviewAttempt(null);
        setUnresolvedAttempt(null);
        setFeedback({ type: "warning", text: msg });
        toast.warning(msg);
        await loadHistory(0);
        return;
      }

      if (result.status === 202 || recordStatus === "pending") {
        const msg = "Post in progress";
        setReviewAttempt(null);
        setUnresolvedAttempt(null);
        setFeedback({
          type: "info",
          text: `${msg}. Refresh history to monitor delivery to ${attempt.channelName}.`,
        });
        toast.info(msg);
        await loadHistory(0);
        return;
      }

      if (result.status === 200 && recordStatus === "sent") {
        const msg = `Posted to ${attempt.channelName}`;
        const blankTemplate = options.templates.find(
          (t) => !String(t?.message ?? "").trim()
        );
        setReviewAttempt(null);
        setUnresolvedAttempt(null);
        setMessage("");
        setBaselineMessage("");
        setSelectedTemplateKey(blankTemplate?.key || "");
        setMessageTouched(false);
        setFeedback({ type: "success", text: msg });
        toast.success(msg);
        await loadHistory(0);
        return;
      }

      // Unexpected non-sent status with 2xx response — direct admin to history without faking success.
      const fallbackMsg =
        record?.message || "Post submitted. Check history to verify delivery status.";
      setReviewAttempt(null);
      setUnresolvedAttempt(null);
      setFeedback({ type: "warning", text: fallbackMsg });
      toast.warning(fallbackMsg);
      await loadHistory(0);
    } catch (err) {
      if (err?.status === 403) {
        handleForbidden(err.message);
        return;
      }

      if (err?.isNetworkError) {
        setReviewAttempt(null);
        setUnresolvedAttempt(attempt);
        const msg =
          "Check post status — the response was lost or timed out. Check history before retrying this exact submission.";
        setFeedback({ type: "warning", text: msg });
        toast.warning("Check post status");
        return;
      }

      if (err?.code === "TELEGRAM_POST_UNCONFIRMED") {
        setReviewAttempt(null);
        setUnresolvedAttempt(null);
        const msg = "Check the Telegram channel before trying again.";
        setFeedback({ type: "warning", text: msg });
        toast.warning(msg);
        await loadHistory(0);
        return;
      }

      if (err?.status === 429) {
        const waitSeconds = parseRetryAfterSeconds(err);
        setReviewAttempt(null);
        setUnresolvedAttempt(null);

        if (waitSeconds && waitSeconds > 0) {
          setRetryUntilMs(Date.now() + waitSeconds * 1000);
          const readyAt = new Date(Date.now() + waitSeconds * 1000).toLocaleTimeString();
          const msg = `Rate limit reached. You can try again in ${formatWaitDuration(waitSeconds)} (around ${readyAt}).`;
          setFeedback({ type: "warning", text: msg });
          toast.warning(msg);
        } else {
          const msg = err?.message || "Rate limit reached. Please wait before trying again.";
          setFeedback({ type: "warning", text: msg });
          toast.warning(msg);
        }
        return;
      }

      if (err?.status === 409 || err?.status === 422) {
        const errMsg = err?.message || "Post could not be submitted. Please review your draft.";

        if (err?.code === "IDEMPOTENCY_KEY_REUSED") {
          setReviewAttempt(null);
          setUnresolvedAttempt(null);
          setFeedback({
            type: "warning",
            text: `${errMsg} Your previous attempt is shown in history. Review the post again to start a new submission.`,
          });
          toast.warning(errMsg);
          await loadHistory(0);
          return;
        }

        if (isChannelConfigError(err)) {
          setReviewAttempt(null);
          setUnresolvedAttempt(null);
          setFeedback({
            type: "warning",
            text: `${errMsg} Channel options have been refreshed — please review your selection again.`,
          });
          toast.warning(errMsg);
          await loadOptions({ notifyOnSelectionReset: true });
          return;
        }

        setReviewError(errMsg);
        setFeedback({ type: "error", text: errMsg });
        toast.error(errMsg);
        return;
      }

      const fallbackError = err?.message || "Failed to post to Telegram channel.";
      setReviewError(fallbackError);
      setFeedback({ type: "error", text: fallbackError });
      toast.error(fallbackError);
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  if (forbiddenMessage) {
    return (
      <div className={styles.accessDenied} role="alert">
        <ShieldAlert size={36} color="var(--danger)" />
        <h2>Access Denied</h2>
        <p>{forbiddenMessage}</p>
      </div>
    );
  }

  return (
    <div className={styles.contentWrap}>
      {/* Composer Card */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h3>
              <Send size={17} color="var(--primary)" />
              Telegram Channel Post Composer
            </h3>
            <p>
              Select a community channel, choose a template or write a custom message, review the exact text, and post to the channel.
            </p>
          </div>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => loadOptions({ notifyOnSelectionReset: true })}
            disabled={optionsLoading || submitting}
          >
            <RefreshCw size={14} className={optionsLoading ? styles.spin : ""} />
            Refresh Options
          </button>
        </div>

        {/* Options load error */}
        {optionsError && (
          <div className={styles.errorBanner} role="alert">
            <AlertCircle size={16} />
            <div className={styles.bannerBody}>
              <span>{optionsError}</span>
              <button
                type="button"
                className={styles.iconActionBtn}
                onClick={() => loadOptions()}
                disabled={optionsLoading}
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Setup warning when bot is unconfigured or all channels unavailable */}
        {needsSetup && (
          <div className={styles.warningBanner} role="status">
            <AlertTriangle size={17} />
            <div>
              <strong>Channel posting setup required</strong>
              {!options.bot_configured
                ? "The Telegram bot is not configured for channel posting yet. Configure the bot in Settings, then refresh options."
                : "All community channels are currently unavailable for posting. Verify bot channel permissions and refresh options."}
            </div>
          </div>
        )}

        {/* Live rate-limit notice */}
        {retryRemainingSeconds > 0 && (
          <div className={styles.warningBanner} role="status" aria-live="polite">
            <AlertTriangle size={17} />
            <div>
              <strong>Wait before posting again</strong>
              Next manual attempt enabled in {formatWaitDuration(retryRemainingSeconds)}.
            </div>
          </div>
        )}

        {/* Submission feedback banner */}
        {feedback && (
          <div
            className={
              feedback.type === "success"
                ? styles.successBanner
                : feedback.type === "warning"
                  ? styles.warningBanner
                  : feedback.type === "error"
                    ? styles.errorBanner
                    : styles.infoBanner
            }
            role={feedback.type === "error" || feedback.type === "warning" ? "alert" : "status"}
            aria-live={feedback.type === "error" ? "assertive" : "polite"}
            style={{ marginTop: 0, marginBottom: 16 }}
          >
            {feedback.type === "success" && <CheckCircle2 size={16} />}
            {feedback.type === "warning" && <AlertTriangle size={16} />}
            {feedback.type === "error" && <AlertCircle size={16} />}
            {feedback.type === "info" && <Info size={16} />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Unresolved lost-response / timeout recovery banner */}
        {unresolvedAttempt && (
          <div className={styles.warningBanner} role="alert">
            <AlertTriangle size={17} />
            <div className={styles.unresolvedBlock}>
              <strong>Check post status</strong>
              <span>
                The previous post to <b>{unresolvedAttempt.channelName}</b> did not return a confirmed response. Check history first, or retry the exact same submission with its original idempotency key.
              </span>
              <div className={styles.actionsCell}>
                <button
                  type="button"
                  className={styles.iconActionBtn}
                  onClick={() => loadHistory(0)}
                  disabled={historyLoading || submitting}
                >
                  <History size={13} />
                  Check History
                </button>
                <button
                  type="button"
                  className={styles.iconActionBtn}
                  onClick={() => submitAttempt(unresolvedAttempt)}
                  disabled={submitting || retryRemainingSeconds > 0}
                >
                  <RotateCcw size={13} />
                  {submitting ? "Retrying..." : "Retry Same Submission"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Composer Form */}
        {optionsLoading && !optionsLoaded ? (
          <div className={styles.formGrid}>
            <div className={styles.skeleton} style={{ height: 64 }} />
            <div className={styles.skeleton} style={{ height: 64 }} />
            <div className={`${styles.skeleton} ${styles.fullWidth}`} style={{ height: 150 }} />
          </div>
        ) : (
          <div className={styles.composerFields}>
            {/* Community Channel */}
            <div className={styles.field}>
              <label htmlFor="tg-channel-select">Community Channel</label>
              <select
                id="tg-channel-select"
                className={styles.select}
                style={{ height: 40 }}
                value={channelSlug}
                disabled={submitting || !options.bot_configured || options.channels.length === 0}
                onChange={(e) => {
                  setChannelSlug(e.target.value);
                  setReviewError("");
                }}
              >
                <option value="">Select a channel</option>
                {options.channels.map((ch) => (
                  <option key={ch.slug} value={ch.slug} disabled={!ch.available}>
                    {ch.name}
                    {ch.available ? "" : " (Unavailable)"}
                  </option>
                ))}
              </select>
              {selectedChannel && (
                <span className={styles.fieldHint}>
                  Posts will be published to <strong>{selectedChannel.name}</strong>.
                </span>
              )}
            </div>

            {/* Template */}
            {options.templates.length > 0 && (
              <div className={styles.field}>
                <span className={styles.fieldLabel} id="tg-template-group-label">
                  Template
                </span>
                <div
                  className={styles.templateGroup}
                  role="group"
                  aria-labelledby="tg-template-group-label"
                >
                  {options.templates.map((tpl) => {
                    const isSelected = selectedTemplateKey === tpl.key;
                    return (
                      <button
                        key={tpl.key}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={submitting}
                        className={`${styles.templateBtn} ${isSelected ? styles.templateBtnActive : ""}`}
                        onClick={(e) => handleTemplateSelect(tpl, e.currentTarget)}
                      >
                        {tpl.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Message */}
            <div className={styles.field}>
              <label htmlFor="tg-channel-message">Message</label>
              <textarea
                id="tg-channel-message"
                className={`${styles.textareaInput} ${isOverLimit ? styles.inputInvalid : ""}`}
                style={{ minHeight: 160 }}
                placeholder="Choose a template or write a message for the selected Telegram channel..."
                value={message}
                disabled={submitting}
                aria-invalid={Boolean(messageValidationError)}
                aria-describedby="tg-channel-message-meta"
                onBlur={() => setMessageTouched(true)}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setReviewError("");
                }}
              />
              <div id="tg-channel-message-meta" className={styles.messageMetaRow}>
                {messageValidationError ? (
                  <span className={styles.fieldError} role="alert">
                    {messageValidationError}
                  </span>
                ) : (
                  <span className={styles.fieldHint}>
                    Spaces and line breaks are preserved exactly as written. Previewed as plain text before sending.
                  </span>
                )}
                <span
                  className={`${styles.charCounter} ${isOverLimit ? styles.charCounterOver : ""}`}
                >
                  {codePointCount.toLocaleString()} / {CHANNEL_POST_MAX_LENGTH.toLocaleString()}
                </span>
              </div>
            </div>

            <div className={styles.formFooter}>
              <button
                ref={reviewBtnRef}
                type="button"
                className={styles.primaryBtn}
                onClick={handleOpenReview}
                disabled={!canReview}
              >
                <Send size={14} />
                Review post
              </button>
            </div>
          </div>
        )}
      </div>

      {/* History Card */}
      <ChannelPostHistory
        items={historyItems}
        loading={historyLoading}
        error={historyError}
        offset={historyOffset}
        limit={CHANNEL_POST_HISTORY_LIMIT}
        channelNameBySlug={channelNameBySlug}
        templateLabelByKey={templateLabelByKey}
        onRefresh={() => loadHistory(historyOffset)}
        onPrevPage={() => loadHistory(Math.max(0, historyOffset - CHANNEL_POST_HISTORY_LIMIT))}
        onNextPage={() => loadHistory(historyOffset + CHANNEL_POST_HISTORY_LIMIT)}
      />

      {/* Replace Edited Draft Dialog */}
      <ReplaceDraftDialog
        open={Boolean(pendingTemplateSwitch)}
        targetTemplateLabel={pendingTemplateSwitch?.label}
        onConfirm={handleConfirmTemplateSwitch}
        onCancel={() => setPendingTemplateSwitch(null)}
        returnFocusRef={templateTriggerRef}
      />

      {/* Review & Confirm Post Dialog */}
      <ChannelPostConfirmDialog
        open={Boolean(reviewAttempt)}
        channelName={reviewAttempt?.channelName}
        templateLabel={reviewAttempt?.templateLabel}
        message={reviewAttempt?.payload?.message || ""}
        submitting={submitting}
        error={reviewError}
        onConfirm={() => submitAttempt(reviewAttempt)}
        onClose={() => {
          if (!submitting) {
            setReviewAttempt(null);
            setReviewError("");
          }
        }}
        returnFocusRef={reviewBtnRef}
      />
    </div>
  );
}

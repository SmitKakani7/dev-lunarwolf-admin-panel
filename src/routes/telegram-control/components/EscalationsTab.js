"use client";

import React, { useState, useEffect, useCallback } from "react";
import { RefreshCw, Send, Info, AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import NoDataFound from "@/components/noDataFound";
import { listEscalations, replyEscalation } from "@/services/telegramAdminApi";
import { formatDateTime, formatSourceType, formatPendingType } from "../utils";
import ReplyEscalationModal from "./ReplyEscalationModal";
import styles from "../telegramControl.module.scss";

function getPartialFailureFromSuccess(res) {
  if (!res || typeof res !== "object") return null;
  const cleanupFailed =
    res.cleanup_ok === false ||
    res.deleted === false ||
    res.ticket_deleted === false ||
    res.queue_cleared === false ||
    res.partial_success === true ||
    Boolean(res.cleanup_error);

  if (!cleanupFailed) return null;

  return {
    deliveryMessage: "Reply delivered to the user on Telegram.",
    cleanupMessage:
      res.cleanup_error ||
      res.warning ||
      res.message ||
      "Ticket cleanup failed, so this item may still appear in the queue.",
  };
}

function getPartialFailureFromError(err) {
  const data = err?.data || {};
  const details = data?.details || {};
  const delivered =
    data.delivered === true ||
    data.sent === true ||
    data.delivery_ok === true ||
    details.delivered === true ||
    /delivered.*(cleanup|delete|remove|queue)/i.test(err?.message || "");

  if (!delivered) return null;

  return {
    deliveryMessage: "Reply delivered to the user on Telegram.",
    cleanupMessage:
      data.cleanup_error ||
      details.cleanup_error ||
      err?.message ||
      "Ticket cleanup failed, so this item may still appear in the queue.",
  };
}

export default function EscalationsTab({ onStatsChange, onForbidden }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionFeedback, setActionFeedback] = useState(null);

  // Track items where DM delivery succeeded but queue cleanup failed (prevent accidental resend)
  const [partialOutcomes, setPartialOutcomes] = useState({});

  const [replyTarget, setReplyTarget] = useState(null);
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState("");

  const loadEscalations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const data = await listEscalations();
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err?.status === 403) {
        onForbidden?.(err.message);
        return;
      }
      setError(err?.message || "Failed to load escalations.");
    } finally {
      setLoading(false);
    }
  }, [onForbidden]);

  useEffect(() => {
    loadEscalations();
  }, [loadEscalations]);

  const handleSendReply = async (replyText) => {
    if (!replyTarget?.id || replying) return;
    const targetId = replyTarget.id;
    const targetLabel = replyTarget.ticket_code || targetId;

    try {
      setReplying(true);
      setReplyError("");
      setActionFeedback(null);

      const res = await replyEscalation(targetId, replyText);
      const partial = getPartialFailureFromSuccess(res);

      setReplyTarget(null);

      if (partial) {
        setPartialOutcomes((prev) => ({ ...prev, [targetId]: partial }));
        setActionFeedback({
          type: "warning",
          text: `${targetLabel}: ${partial.deliveryMessage} ${partial.cleanupMessage} Do not resend.`,
        });
        toast.warning("Reply delivered, but ticket cleanup failed. Do not resend.");
      } else {
        setActionFeedback({
          type: "success",
          text: `Reply sent for ${targetLabel}. Queue refreshed.`,
        });
        toast.success("Reply sent via Telegram DM.");
      }

      // Always refresh the queue after sending
      await loadEscalations();
      onStatsChange?.();
    } catch (err) {
      if (err?.status === 403) {
        onForbidden?.(err.message);
        setReplyTarget(null);
        return;
      }

      const partial = getPartialFailureFromError(err);
      if (partial) {
        setReplyTarget(null);
        setPartialOutcomes((prev) => ({ ...prev, [targetId]: partial }));
        setActionFeedback({
          type: "warning",
          text: `${targetLabel}: ${partial.deliveryMessage} ${partial.cleanupMessage} Do not resend.`,
        });
        toast.warning("Reply delivered, but ticket cleanup failed. Do not resend.");
        await loadEscalations();
        onStatsChange?.();
        return;
      }

      setReplyError(err?.message || "Failed to send reply.");
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className={styles.contentWrap}>
      {/* Queue Notes */}
      <div className={styles.infoBanner} style={{ alignItems: "center" }}>
        <Info size={16} style={{ marginTop: 0 }} />
        <span>
          <strong>Queue Notes:</strong> Users who request human support through Telegram will appear here.
        </span>
      </div>

      {/* Support Queue */}
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <div>
            <h3>Support Queue</h3>
            <p>{items.length} pending item{items.length === 1 ? "" : "s"} awaiting reply.</p>
          </div>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={loadEscalations}
            disabled={loading}
          >
            <RefreshCw size={14} className={loading ? styles.spin : ""} />
            Refresh
          </button>
        </div>

        {actionFeedback && (
          <div
            className={
              actionFeedback.type === "warning" ? styles.warningBanner : styles.successBanner
            }
            style={{ marginTop: 0, marginBottom: 16 }}
          >
            {actionFeedback.type === "warning" ? (
              <AlertTriangle size={16} />
            ) : (
              <CheckCircle2 size={16} />
            )}
            <span>{actionFeedback.text}</span>
          </div>
        )}

        {error && (
          <div className={styles.errorBanner}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className={styles.escalationList}>
            {[1, 2, 3].map((i) => (
              <div key={i} className={styles.skeleton} style={{ height: 130 }} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div style={{ padding: "36px 16px" }}>
            <NoDataFound
              message="No pending support requests"
              description="All support requests have been handled."
            />
          </div>
        ) : (
          <div className={styles.escalationList}>
            {items.map((item) => {
              const userLabel =
                [
                  item.sender_username ? `@${item.sender_username}` : null,
                  item.sender_email || null,
                  item.sender_telegram_id != null ? `TG ID: ${item.sender_telegram_id}` : null,
                ]
                  .filter(Boolean)
                  .join(" | ") || "Unknown sender";

              const isAwaitingReply = item.pending_type === "awaiting_admin_reply";
              const partial = partialOutcomes[item.id];

              return (
                <div key={item.id} className={styles.escalationCard}>
                  <div className={styles.escalationHead}>
                    <div className={styles.escalationMeta}>
                      <span
                        className={`${styles.badge} ${
                          isAwaitingReply ? styles.badgeWarning : styles.badgePrimary
                        }`}
                      >
                        {formatPendingType(item.pending_type)}
                      </span>
                      {item.ticket_code && (
                        <span className={`${styles.badge} ${styles.badgeNeutral} ${styles.mono}`}>
                          {item.ticket_code}
                        </span>
                      )}
                      <span className={`${styles.badge} ${styles.badgeNeutral}`}>
                        {formatSourceType(item.source_type)}
                      </span>
                      {item.channel_slug && (
                        <span className={`${styles.badge} ${styles.badgeNeutral} ${styles.mono}`}>
                          {item.channel_slug}
                        </span>
                      )}
                    </div>

                    <div className={styles.actionsCell}>
                      {partial ? (
                        <span className={`${styles.badge} ${styles.badgeWarning}`}>
                          <AlertTriangle size={12} />
                          Delivered — do not resend
                        </span>
                      ) : (
                        isAwaitingReply && (
                          <button
                            type="button"
                            className={`${styles.iconActionBtn} ${styles.iconActionPrimary}`}
                            onClick={() => {
                              setReplyError("");
                              setReplyTarget(item);
                            }}
                          >
                            <Send size={13} />
                            Reply
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  {partial && (
                    <div className={styles.warningBanner} style={{ marginBottom: 0 }}>
                      <AlertTriangle size={16} />
                      <div>
                        <strong>{partial.deliveryMessage}</strong>
                        <span>
                          Ticket cleanup failed: {partial.cleanupMessage}. Automatic resend is
                          disabled to avoid duplicate messages.
                        </span>
                      </div>
                    </div>
                  )}

                  <div className={styles.userSecondary}>{userLabel}</div>

                  {item.question_text && (
                    <div className={styles.qaBlock}>
                      <strong>Question</strong>
                      {item.question_text}
                    </div>
                  )}

                  {item.answer_text && (
                    <div className={styles.qaBlock}>
                      <strong>Assistant Answer</strong>
                      {item.answer_text}
                    </div>
                  )}

                  <div className={styles.escalationFoot}>
                    <span>Created: {formatDateTime(item.created_at)}</span>
                    {item.pending_type === "pending_start" && item.expires_at && (
                      <span>Expires: {formatDateTime(item.expires_at)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {replyTarget && (
        <ReplyEscalationModal
          escalation={replyTarget}
          sending={replying}
          apiError={replyError}
          onSubmit={handleSendReply}
          onClose={() => {
            if (!replying) {
              setReplyTarget(null);
              setReplyError("");
            }
          }}
        />
      )}
    </div>
  );
}

"use client";

import React from "react";
import {
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  History,
} from "lucide-react";
import CommonTable from "@/components/commonTable";
import {
  CHANNEL_POST_HISTORY_LIMIT,
  formatDateTime,
  getChannelPostStatusMeta,
} from "../utils";
import styles from "../telegramControl.module.scss";

const STATUS_BADGE_CLASS = {
  success: styles.badgeSuccess,
  warning: styles.badgeWarning,
  danger: styles.badgeDanger,
  neutral: styles.badgeNeutral,
};

export default function ChannelPostHistory({
  items = [],
  loading = false,
  error = "",
  offset = 0,
  limit = CHANNEL_POST_HISTORY_LIMIT,
  channelNameBySlug = {},
  templateLabelByKey = {},
  onRefresh,
  onPrevPage,
  onNextPage,
}) {
  const canGoPrev = offset > 0 && !loading;
  const canGoNext = items.length >= limit && !loading;
  const rangeStart = offset + 1;
  const rangeEnd = offset + items.length;

  const columns = ["Channel", "Template", "Status", "Telegram Message ID", "Time"];

  const rows = items.map((post, index) => {
    const channelLabel =
      post.channel_name || channelNameBySlug[post.channel_slug] || post.channel_slug || "—";
    const templateLabel =
      post.template_label || templateLabelByKey[post.template_key] || post.template_key || "—";
    const statusMeta = getChannelPostStatusMeta(post.status);
    const telegramMessageId = post.telegram_message_id ?? post.message_id ?? null;
    const rowKey = post.id ?? `${post.channel_slug || "post"}-${post.created_at || index}`;

    return [
      <span key={`${rowKey}-channel`} className={styles.userPrimary}>
        {channelLabel}
      </span>,
      <span key={`${rowKey}-template`} className={styles.userSecondary}>
        {templateLabel}
      </span>,
      <span
        key={`${rowKey}-status`}
        className={`${styles.badge} ${STATUS_BADGE_CLASS[statusMeta.tone] || styles.badgeNeutral}`}
      >
        {statusMeta.label}
      </span>,
      <span
        key={`${rowKey}-msg-id`}
        className={telegramMessageId != null ? styles.mono : styles.userSecondary}
      >
        {telegramMessageId != null ? String(telegramMessageId) : "—"}
      </span>,
      <span key={`${rowKey}-time`} className={styles.userSecondary}>
        {formatDateTime(post.created_at)}
      </span>,
    ];
  });

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <div>
          <h3>
            <History size={17} color="var(--primary)" />
            Channel Post History
          </h3>
          <p>Recent Telegram channel post attempts and delivery results.</p>
        </div>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={14} className={loading ? styles.spin : ""} />
          Refresh History
        </button>
      </div>

      {error && (
        <div className={styles.errorBanner} role="alert">
          <AlertCircle size={16} />
          <div className={styles.bannerBody}>
            <span>{error}</span>
            <button
              type="button"
              className={styles.iconActionBtn}
              onClick={onRefresh}
              disabled={loading}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      <CommonTable
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage={offset > 0 ? "No more posts on this page" : "No channel posts yet"}
        emptyDescription={
          offset > 0
            ? "Use Previous to return to earlier channel posts."
            : "Posts sent from the composer will appear here."
        }
      />

      {(offset > 0 || items.length > 0) && (
        <div className={styles.offsetPagination}>
          <span className={styles.userSecondary}>
            {items.length > 0
              ? `Showing items ${rangeStart}–${rangeEnd}`
              : `Offset ${offset}`}
          </span>
          <div className={styles.actionsCell}>
            <button
              type="button"
              className={styles.iconActionBtn}
              onClick={onPrevPage}
              disabled={!canGoPrev}
            >
              <ChevronLeft size={14} />
              Previous
            </button>
            <button
              type="button"
              className={styles.iconActionBtn}
              onClick={onNextPage}
              disabled={!canGoNext}
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

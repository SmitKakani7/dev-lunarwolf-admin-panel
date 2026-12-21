"use client";
import React from "react";
import { ROUTES, STATUS_ACTIONS } from "../constants";
import Modal from "../shared/Modal";
import { ActionButton } from "../shared/ui";
import styles from "../styles/admin.module.scss";

/** Buttons for the status changes allowed from the current status. */
export function ClassStatusActions({ cls, statusControl, size, canPublish = true }) {
  const { changeStatus, busy } = statusControl;
  const labels = {
    published: "Publish",
    archived: "Archive",
    draft: "Move to draft",
  };
  return (STATUS_ACTIONS[cls.status] || []).map((status) => (
    <ActionButton
      key={status}
      size={size}
      variant={status === "published" ? "primary" : "secondary"}
      isLoading={busy?.classId === cls.id && busy.status === status}
      disabled={busy?.classId === cls.id || (status === "published" && !canPublish)}
      onClick={() => changeStatus(cls, status)}
    >
      {labels[status]}
    </ActionButton>
  ));
}

/** Lists what is missing when the server refuses to publish. */
export function PublishProblemsModal({ statusControl }) {
  const { publishError, clearPublishError } = statusControl;
  if (!publishError) return null;
  return (
    <Modal
      title="This class is not ready to publish"
      onClose={clearPublishError}
      footer={
        <ActionButton href={ROUTES.classTab(publishError.cls.id, "overview")} onClick={clearPublishError}>
          Open class
        </ActionButton>
      }
    >
      <p>{publishError.error.message}</p>
      <ul className={styles.problemList}>
        {publishError.error.problems.map((problem) => (
          <li key={problem}>{problem}</li>
        ))}
      </ul>
    </Modal>
  );
}

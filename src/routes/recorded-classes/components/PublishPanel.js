"use client";
import React from "react";
import classNames from "classnames";
import { useClassStatus } from "../hooks/useClassStatus";
import { CheckIcon } from "../shared/icons";
import { ActionButton } from "../shared/ui";
import { useAdminClass } from "./ClassShell";
import { ClassStatusActions, PublishProblemsModal } from "./ClassStatusActions";
import styles from "../styles/admin.module.scss";

const STATUS_TEXT = {
  draft: "Only admins can see this class. Publish it to show it to students.",
  published: "Students can see this class in the catalog.",
  archived: "Hidden from the catalog. Students who have it keep access.",
};

/** What the current status means, what is missing, and the buttons to change it. */
export default function PublishPanel() {
  const { cls, refresh, openEdit } = useAdminClass();
  const statusControl = useClassStatus(refresh);
  const problems = cls.publish_problems || [];
  const isPublished = cls.status === "published";
  return (
    <aside className={classNames(styles.panel, styles.publishPanel)}>
      <h2>{isPublished ? "This class is live" : "Publish this class"}</h2>
      <p className={styles.sectionDescription}>{STATUS_TEXT[cls.status]}</p>
      {problems.length > 0 && (
        <>
          <strong className={styles.problemTitle}>Still to do:</strong>
          <ul className={styles.problemList}>
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </>
      )}
      {problems.length === 0 && !isPublished && (
        <p className={styles.ready}>
          <CheckIcon size={16} />
          Ready to publish.
        </p>
      )}
      <div className={styles.publishActions}>
        <ClassStatusActions cls={cls} statusControl={statusControl} canPublish={problems.length === 0} />
        {problems.length > 0 && (
          <ActionButton variant="secondary" onClick={openEdit}>
            Edit class
          </ActionButton>
        )}
      </div>
      <PublishProblemsModal statusControl={statusControl} />
    </aside>
  );
}

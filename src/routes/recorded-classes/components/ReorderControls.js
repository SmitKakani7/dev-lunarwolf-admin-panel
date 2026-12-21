"use client";
import React from "react";
import { ArrowDownIcon, ArrowUpIcon, GripIcon } from "../shared/icons";
import sharedStyles from "../styles/shared.module.scss";
import styles from "../styles/admin.module.scss";

export default function ReorderControls({ reorder, index, count, name, isDisabled }) {
  return (
    <span className={styles.reorder}>
      <span className={styles.grip} title="Drag to reorder" {...reorder.getHandleProps(index)}>
        <GripIcon size={16} />
      </span>
      <button
        type="button"
        className={sharedStyles.iconButton}
        disabled={isDisabled || index === 0}
        onClick={() => reorder.move(index, index - 1)}
        aria-label={`Move ${name} up`}
      >
        <ArrowUpIcon size={14} />
      </button>
      <button
        type="button"
        className={sharedStyles.iconButton}
        disabled={isDisabled || index === count - 1}
        onClick={() => reorder.move(index, index + 1)}
        aria-label={`Move ${name} down`}
      >
        <ArrowDownIcon size={14} />
      </button>
    </span>
  );
}

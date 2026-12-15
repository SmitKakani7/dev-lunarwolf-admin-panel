import React from "react";
import styles from "./deleteModal.module.scss";
import CloseIcon from "@/icons/closeIcon";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";

const Close = "/assets/icons/close.svg";
const DeleteIcon = "/assets/icons/Delete.svg";

export default function DeleteModal({ title, description, onClose, onDelete, isLoading }) {
  return (
    <div className={styles.deleteModalAlignment}>
      <div className={styles.usermodal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h2>{title || "Delete"}</h2>
          <button type="button" className={styles.closeIcon} onClick={onClose} aria-label="Close">
            <CloseIcon color="currentColor" />
          </button>
        </div>
        <div className={styles.modalBody}>
          <div className={styles.deleteContent}>
            <div className={styles.description}>
              {description}
            </div>
          </div>
          <div className={styles.buttonRightAlignment}>
            <OutlineButton text="Cancel" icon={Close} onClick={onClose} disabled={isLoading} />
            <Button variant="danger" text="Delete" icon={DeleteIcon} onClick={onDelete} isLoading={isLoading} />
          </div>
        </div>
      </div>
    </div>
  );
}

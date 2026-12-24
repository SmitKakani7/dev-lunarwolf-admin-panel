"use client";
import React, { useState } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";

const CloseImg = "/assets/icons/close.svg";

export default function MomFormModal({ meeting, onClose, onSubmit, isLoading }) {
    const [mom, setMom] = useState(meeting?.mom || "");

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!mom.trim()) return;
        const ok = await onSubmit(meeting.id, mom.trim());
        if (ok) onClose();
    };

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.smallModal} onClick={(e) => e.stopPropagation()}>
                <div className={styles.smallModalHeader}>
                    <h2>Minutes of Meeting</h2>
                    <div className={styles.closeIcon} onClick={onClose}><CloseIcon color="#fff" /></div>
                </div>
                <form onSubmit={handleSubmit} noValidate>
                    <div className={styles.smallModalBody}>
                        <div className={styles.formField}>
                            <label className={styles.fieldLabel}>MoM *</label>
                            <textarea
                                className={styles.textarea}
                                rows={5}
                                placeholder="Enter meeting minutes..."
                                value={mom}
                                onChange={(e) => setMom(e.target.value.trimStart())}
                            />
                        </div>
                    </div>
                    <div className={styles.smallModalFooter}>
                        <OutlineButton text="Cancel" icon={CloseImg} type="button" onClick={onClose} disabled={isLoading} />
                        <Button text="Save" type="submit" isLoading={isLoading} />
                    </div>
                </form>
            </div>
        </div>
    );
}

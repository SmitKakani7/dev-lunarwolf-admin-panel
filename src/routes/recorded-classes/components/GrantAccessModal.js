"use client";
import React, { useState } from "react";
import { toast } from "sonner";
import { adminClassesApi, findUserByEmail } from "@/services/recordedClasses/adminApi";
import { Field, TextInput, Toggle } from "../shared/fields";
import Modal from "../shared/Modal";
import { ActionButton } from "../shared/ui";
import { validateAccessDays } from "../utils/validation";
import styles from "../styles/admin.module.scss";

/** Find a user by email, then give access for a number of days or for life. */
export default function GrantAccessModal({ classId, student, onClose, onGranted }) {
  const [email, setEmail] = useState("");
  const [user, setUser] = useState(student || null);
  const [isLifetime, setIsLifetime] = useState(true);
  const [days, setDays] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState("");

  const findUser = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrors({ email: "Enter a full email address." });
      return;
    }
    setErrors({});
    setBusy("find");
    try {
      const found = await findUserByEmail(email);
      if (found) {
        setUser({
          user_id: found.id,
          email: found.email,
          name: [found.first_name, found.last_name].filter(Boolean).join(" "),
        });
      } else {
        setErrors({ email: "No account uses this email." });
      }
    } catch (failure) {
      setErrors({ email: failure.message });
    } finally {
      setBusy("");
    }
  };

  const grant = async () => {
    const daysError = isLifetime ? "" : validateAccessDays(days);
    setErrors({ access_days: daysError });
    if (daysError) return;
    setBusy("grant");
    try {
      await adminClassesApi.grantAccess(classId, user.user_id, isLifetime ? null : Number(days));
      toast.success("Access granted");
      onGranted();
    } catch (failure) {
      setErrors({ ...failure.fieldErrors, form: failure.message });
      setBusy("");
    }
  };

  const submit = (event) => {
    event.preventDefault();
    if (user) grant();
    else findUser();
  };

  return (
    <Modal
      title="Grant access"
      onClose={onClose}
      isLocked={busy === "grant"}
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={busy === "grant"}>
            Cancel
          </ActionButton>
          <ActionButton type="submit" form="grant-form" isLoading={Boolean(busy)}>
            {user ? "Grant access" : "Find user"}
          </ActionButton>
        </>
      }
    >
      <form id="grant-form" className={styles.modalForm} onSubmit={submit} noValidate>
        {user ? (
          <>
            <div className={styles.pickedUser}>
              <span>
                {user.name && <strong>{user.name}</strong>}
                <small>{user.email}</small>
              </span>
              {!student && (
                <ActionButton variant="ghost" size="small" onClick={() => setUser(null)}>
                  Change
                </ActionButton>
              )}
            </div>
            <Toggle label="Lifetime access" checked={isLifetime} onChange={setIsLifetime} />
            {!isLifetime && (
              <Field label="Days of access" error={errors.access_days} isRequired>
                <TextInput value={days} onChange={setDays} inputMode="numeric" autoFocus />
              </Field>
            )}
          </>
        ) : (
          <Field
            label="User email"
            error={errors.email}
            hint="Enter the full email of the account."
            isRequired
          >
            <TextInput type="email" value={email} onChange={setEmail} autoFocus autoComplete="off" />
          </Field>
        )}
        {errors.form && (
          <p className={styles.formError} role="alert">
            {errors.form}
          </p>
        )}
      </form>
    </Modal>
  );
}

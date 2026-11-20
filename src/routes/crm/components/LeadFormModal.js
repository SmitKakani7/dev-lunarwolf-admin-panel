"use client";
import React, { useState, useEffect } from "react";
import styles from "../crm.module.scss";
import CloseIcon from "@/icons/closeIcon";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import Input from "@/components/input";
import PhoneInput from "@/components/phoneInput";
import StyledSelect from "@/components/styledSelect";
import { isValidEmail, isValidPhone, cleanFormData } from "@/utils/validation";
import { fetchUsersWithRoles } from "@/api/supabaseRoles";
import { fetchLookupItems } from "@/api/supabaseLookups";

const CloseImg = "/assets/icons/close.svg";

export default function LeadFormModal({
  onClose,
  onSubmit,
  isLoading,
  sourceOptions: sourceOptionsProp,
  projectOptions: projectOptionsProp,
}) {
  const [form, setForm] = useState({
    name: "", email: "", phone_number: "",
    source: "", project: "", description: "", assigned_to: "",
  });
  const [errors, setErrors] = useState({});
  const [userOptions, setUserOptions] = useState([]);
  const [fetchingUsers, setFetchingUsers] = useState(true);

  // Dynamic options fetched from DB (used when props are not provided)
  const [dbSourceOptions, setDbSourceOptions] = useState([]);
  const [dbProjectOptions, setDbProjectOptions] = useState([]);
  const [fetchingOptions, setFetchingOptions] = useState(true);

  // Use props if provided, otherwise use DB-fetched options
  const sourceOptions = sourceOptionsProp || dbSourceOptions;
  const projectOptions = projectOptionsProp || dbProjectOptions;

  useEffect(() => {
    // Only fetch from DB if props were not provided
    if (sourceOptionsProp && projectOptionsProp) {
      setFetchingOptions(false);
      return;
    }
    const loadOptions = async () => {
      try {
        const [sources, projects] = await Promise.all([
          !sourceOptionsProp ? fetchLookupItems("lead_sources") : Promise.resolve(null),
          !projectOptionsProp ? fetchLookupItems("projects") : Promise.resolve(null),
        ]);
        if (sources) {
          setDbSourceOptions(sources.map((item) => ({ value: item.value, label: item.label })));
        }
        if (projects) {
          setDbProjectOptions(projects.map((item) => ({ value: item.value, label: item.label })));
        }
      } catch {
        // Keep empty arrays on failure
      } finally {
        setFetchingOptions(false);
      }
    };
    loadOptions();
  }, [sourceOptionsProp, projectOptionsProp]);

  useEffect(() => {
    fetchUsersWithRoles({ page: 1, limit: 100, role_name: "sales" })
      .then((res) => {
        const opts = (res.data || []).map((u) => ({
          value: u.id,
          label: `${u.first_name} ${u.last_name}`.trim() || u.email,
        }));
        setUserOptions(opts);
      })
      .catch(() => { })
      .finally(() => setFetchingUsers(false));
  }, []);

  const set = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const setSelect = (field) => (option) => {
    setForm((prev) => ({ ...prev, [field]: option ? option.value : "" }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const setPhone = (value) => {
    setForm((prev) => ({ ...prev, phone_number: value || "" }));
    setErrors((prev) => ({ ...prev, phone_number: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) {
      errs.name = "Name is required";
    } else if (form.name.trim().length < 2) {
      errs.name = "Name must be at least 2 characters";
    }
    if (!form.source.trim()) errs.source = "Source is required";
    if (!form.project.trim()) errs.project = "Project is required";
    if (!form.phone_number) {
      errs.phone_number = "Phone number is required";
    } else if (!isValidPhone(form.phone_number)) {
      errs.phone_number = "Enter a valid phone number (7–15 digits)";
    }
    if (!form.email.trim() || !isValidEmail(form.email)) {
      errs.email = "Enter a valid email address";
    }
    if (!form.description.trim()) errs.description = "Description is required";
    if (!form.assigned_to) errs.assigned_to = "Please assign this lead to a user";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const ok = await onSubmit(cleanFormData({
      name: form.name,
      email: form.email,
      phone_number: form.phone_number,
      source: form.source,
      project: form.project,
      description: form.description,
      assigned_to: form.assigned_to,
    }));
    if (ok) onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.formModal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.formModalHeader}>
          <h2>Add New Lead</h2>
          <div className={styles.closeIcon} onClick={onClose}><CloseIcon color="#fff" /></div>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className={styles.formBody}>
            <div className={styles.formRow}>
              <div className={styles.formField}>
                <Input
                  label="Name *"
                  placeholder="Full name"
                  value={form.name}
                  onChange={set("name")}
                  error={errors.name}
                  maxLength={100}
                />
              </div>
              <div className={styles.formField}>
                <PhoneInput
                  label="Phone *"
                  value={form.phone_number}
                  onChange={setPhone}
                  error={errors.phone_number}
                  placeholder="Phone number"
                  defaultCountry="IN"
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formField}>
                <Input
                  label="Email *"
                  placeholder="email@example.com"
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  error={errors.email}
                  maxLength={100}
                />
              </div>
              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Source *</label>
                <StyledSelect
                  options={sourceOptions}
                  value={sourceOptions.find((o) => o.value === form.source) || null}
                  onChange={setSelect("source")}
                  placeholder="Select source..."
                  error={errors.source}
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Project *</label>
                <StyledSelect
                  options={projectOptions}
                  value={projectOptions.find((o) => o.value === form.project) || null}
                  onChange={setSelect("project")}
                  placeholder="Select project..."
                  error={errors.project}
                />
              </div>
              <div className={styles.formField}>
                <label className={styles.fieldLabel}>Assigned To *</label>
                <StyledSelect
                  options={userOptions}
                  value={userOptions.find((o) => o.value === form.assigned_to) || null}
                  onChange={setSelect("assigned_to")}
                  placeholder={fetchingUsers ? "Loading users..." : "Select user..."}
                  isDisabled={fetchingUsers || isLoading}
                  error={errors.assigned_to}
                />
              </div>
            </div>

            <div className={styles.formField}>
              <label className={styles.fieldLabel}>Description *</label>
              <textarea
                className={styles.textarea}
                rows={3}
                placeholder="Additional notes..."
                value={form.description}
                onChange={set("description")}
                maxLength={500}
              />
              {errors.description && <span className={styles.fieldError}>{errors.description}</span>}
            </div>
          </div>

          <div className={styles.formFooter}>
            <OutlineButton text="Cancel" icon={CloseImg} type="button" onClick={onClose} disabled={isLoading} />
            <Button text="Create Lead" type="submit" isLoading={isLoading} />
          </div>
        </form>
      </div>
    </div>
  );
}

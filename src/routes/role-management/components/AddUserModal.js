"use client";
import React, { useState, useEffect } from "react";
import styles from "../roleManagement.module.scss";
import ModalHeader from "@/components/modalHeader";
import Button from "@/components/button";
import OutlineButton from "@/components/outlineButton";
import Input from "@/components/input";
import PhoneInput from "@/components/phoneInput";
import StyledSelect from "@/components/styledSelect";
import { fetchAllRoles } from "@/api/supabaseRoles";
import { getLanguages, getDepartments } from "@/api/crm";
import { isValidEmail, isValidPhone, cleanFormData } from "@/utils/validation";

const EyeIcon = "/assets/icons/Eye.svg";
const EyeOffIcon = "/assets/icons/lockeye.svg"; // reuse same icon, toggle via state

export default function AddUserModal({ onClose, onSubmit, isLoading, user }) {
  const isEdit = !!user;
  const [roleOptions, setRoleOptions] = useState([]);
  const [fetchingRoles, setFetchingRoles] = useState(true);
  const [selectedRolePerms, setSelectedRolePerms] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [langOptions, setLangOptions] = useState([]);
  const [deptOptions, setDeptOptions] = useState([]);
  const [fetchingOptions, setFetchingOptions] = useState(true);

  const [form, setForm] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    email: user?.email || "",
    phone_number: user?.phone_number || "",
    password: "",
    confirm_password: "",
    role_id: user?.role_id || null,
    languages: user?.languages || [],
    departments: user?.departments || [],
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    Promise.all([
      fetchAllRoles(),
      getLanguages().catch(() => ({ data: [] })),
      getDepartments().catch(() => ({ data: [] })),
    ])
      .then(([roles, langsRes, deptsRes]) => {
        const opts = roles
          .filter((r) => r.name.toLowerCase() !== "user")
          .map((r) => ({
            value: r.id,
            label: r.name,
            permissions: r.permissions || [],
          }));
        setRoleOptions(opts);
        // pre-fill permissions preview when editing
        if (user?.role_id) {
          const match = opts.find((o) => o.value === user.role_id);
          if (match) setSelectedRolePerms(match.permissions);
        }

        const langs = langsRes.data?.data || langsRes.data || [];
        setLangOptions(langs.map((l) => ({
          value: l.value || l.label || "",
          label: l.label || l.name || "",
        })));

        const depts = deptsRes.data?.data || deptsRes.data || [];
        setDeptOptions(depts.map((d) => ({
          value: d.value || d.label || "",
          label: d.label || d.name || "",
        })));
      })
      .catch(() => { })
      .finally(() => {
        setFetchingRoles(false);
        setFetchingOptions(false);
      });
  }, [user]);

  const set = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value.trimStart() }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const setPhone = (value) => {
    setForm((prev) => ({ ...prev, phone_number: value || "" }));
    setErrors((prev) => ({ ...prev, phone_number: "" }));
  };

  const validate = () => {
    const errs = {};

    if (!form.first_name.trim())
      errs.first_name = "First name is required";
    else if (form.first_name.trim().length < 2)
      errs.first_name = "First name must be at least 2 characters";

    if (!form.last_name.trim())
      errs.last_name = "Last name is required";
    else if (form.last_name.trim().length < 2)
      errs.last_name = "Last name must be at least 2 characters";

    if (!isEdit) {
      if (!form.email.trim())
        errs.email = "Email is required";
      else if (!isValidEmail(form.email))
        errs.email = "Enter a valid email address";
    }

    if (!form.phone_number.trim()) {
      errs.phone_number = "Phone number is required";
    } else if (!isValidPhone(form.phone_number)) {
      errs.phone_number = "Enter a valid phone number (7–15 digits)";
    }

    if (!isEdit) {
      if (!form.password)
        errs.password = "Password is required";
      else if (form.password.length < 8)
        errs.password = "Password must be at least 8 characters";
      else if (!/[A-Z]/.test(form.password))
        errs.password = "Password must contain at least one uppercase letter";
      else if (!/[0-9]/.test(form.password))
        errs.password = "Password must contain at least one number";

      if (!form.confirm_password)
        errs.confirm_password = "Please confirm the password";
      else if (form.password !== form.confirm_password)
        errs.confirm_password = "Passwords do not match";
    }

    if (!form.role_id)
      errs.role_id = "Please select a role";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const payload = cleanFormData({
      first_name: form.first_name,
      last_name: form.last_name,
      email: form.email.toLowerCase(),
      phone_number: form.phone_number,
      role_id: form.role_id,
      languages: form.languages,
      departments: form.departments,
      department: form.departments.length > 0 ? form.departments[0] : "",
    });
    if (!isEdit) {
      payload.password = form.password;
    }
    await onSubmit(payload);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.addUserModal} onClick={(e) => e.stopPropagation()}>

        <ModalHeader title={isEdit ? "Edit User" : "Add New User"} onClose={onClose} />

        {/* Body */}
        <form onSubmit={handleSubmit} noValidate className={styles.addUserForm}>
          <div className={styles.addUserBody}>
            <div className={styles.formRow}>
              <div className={styles.formField}>
                <Input
                  label="First Name *"
                  placeholder="John"
                  value={form.first_name}
                  onChange={set("first_name")}
                  error={errors.first_name}
                  maxLength={50}
                />
              </div>
              <div className={styles.formField}>
                <Input
                  label="Last Name *"
                  placeholder="Doe"
                  value={form.last_name}
                  onChange={set("last_name")}
                  error={errors.last_name}
                  maxLength={50}
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formField}>
                <Input
                  label="Email Address *"
                  placeholder="john@example.com"
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  error={errors.email}
                  disabled={isEdit}
                  maxLength={100}
                />
              </div>
              <div className={styles.formField}>
                <PhoneInput
                  label="Phone Number *"
                  placeholder="Phone number"
                  value={form.phone_number}
                  onChange={setPhone}
                  error={errors.phone_number}
                  defaultCountry="IN"
                />
              </div>
            </div>

            {!isEdit && (
              <div className={styles.formRow}>
                <div className={styles.formField}>
                  <Input
                    label="Password *"
                    placeholder="Min 8 chars, 1 uppercase, 1 number"
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={set("password")}
                    error={errors.password}
                    icon={showPassword ? EyeIcon : EyeOffIcon}
                    onIconClick={() => setShowPassword((v) => !v)}
                    maxLength={50}
                  />
                </div>
                <div className={styles.formField}>
                  <Input
                    label="Confirm Password *"
                    placeholder="Re-enter password"
                    type={showConfirm ? "text" : "password"}
                    value={form.confirm_password}
                    onChange={set("confirm_password")}
                    error={errors.confirm_password}
                    icon={showConfirm ? EyeIcon : EyeOffIcon}
                    onIconClick={() => setShowConfirm((v) => !v)}
                    maxLength={50}
                  />
                </div>
              </div>
            )}

            <div className={styles.formField}>
              <label className={styles.selectLabel}>Role *</label>
              <StyledSelect
                options={roleOptions}
                value={roleOptions.find((o) => o.value === form.role_id) || null}
                onChange={(opt) => {
                  setForm((prev) => ({ ...prev, role_id: opt?.value || null }));
                  setErrors((prev) => ({ ...prev, role_id: "" }));
                  setSelectedRolePerms(opt?.permissions || []);
                }}
                placeholder={fetchingRoles ? "Loading roles..." : "Select a role..."}
                isDisabled={fetchingRoles || isLoading}
              />
              {errors.role_id && (
                <span className={styles.fieldError}>{errors.role_id}</span>
              )}
            </div>

            <div className={styles.formRow}>
              <div className={styles.formField}>
                <label className={styles.selectLabel}>Languages</label>
                <StyledSelect
                  isMulti
                  options={langOptions}
                  value={langOptions.filter((o) => form.languages.includes(o.value))}
                  onChange={(opts) => {
                    const values = opts ? opts.map((o) => o.value) : [];
                    setForm((prev) => ({ ...prev, languages: values }));
                  }}
                  placeholder={fetchingOptions ? "Loading languages..." : "Select languages..."}
                  isDisabled={fetchingOptions || isLoading}
                />
              </div>
              <div className={styles.formField}>
                <label className={styles.selectLabel}>Departments</label>
                <StyledSelect
                  isMulti
                  options={deptOptions}
                  value={deptOptions.filter((o) => form.departments.includes(o.value))}
                  onChange={(opts) => {
                    const values = opts ? opts.map((o) => o.value) : [];
                    setForm((prev) => ({ ...prev, departments: values }));
                  }}
                  placeholder={fetchingOptions ? "Loading departments..." : "Select departments..."}
                  isDisabled={fetchingOptions || isLoading}
                />
              </div>
            </div>

        
          </div>

          {/* Pinned footer */}
          <div className={styles.addUserFooter}>
            <OutlineButton text="Cancel" type="button" onClick={onClose} disabled={isLoading} />
            <Button type="submit" isLoading={isLoading} text={isEdit ? "Save Changes" : "Create User"} />
          </div>
        </form>
      </div>
    </div>
  );
}

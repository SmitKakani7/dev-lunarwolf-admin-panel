"use client";
import React, { useEffect, useId, useRef, useState } from "react";
import classNames from "classnames";
import { SEARCH_DEBOUNCE_MS } from "../constants";
import { SearchIcon } from "./icons";
import styles from "../styles/shared.module.scss";

/** Label, hint and error around one control. The child gets the id and aria attributes. */
export function Field({ label, error, hint, isRequired = false, className, children }) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={classNames(styles.field, className)}>
      {label && (
        <label htmlFor={id}>
          {label}
          {isRequired && <span aria-hidden="true"> *</span>}
        </label>
      )}
      {React.cloneElement(children, {
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {(error || hint) && (
        <p id={noteId} className={error ? styles.fieldError : styles.fieldHint}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function TextInput({ onChange, className, ...props }) {
  return (
    <input
      className={classNames(styles.input, className)}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  );
}

export function TextArea({ onChange, ...props }) {
  return (
    <textarea
      className={classNames(styles.input, styles.textarea)}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    />
  );
}

export function SelectInput({ onChange, options, placeholder, ...props }) {
  return (
    <select
      className={classNames(styles.input, styles.select)}
      onChange={(event) => onChange(event.target.value)}
      {...props}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ checked, onChange, label, hint, disabled = false, isLabelHidden = false }) {
  return (
    <label className={classNames(styles.toggle, disabled && styles.toggleDisabled)}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className={styles.toggleTrack} aria-hidden="true" />
      <span className={isLabelHidden ? styles.srOnly : undefined}>
        {label}
        {hint && <small>{hint}</small>}
      </span>
    </label>
  );
}

/** Text filter that reports its value after the user stops typing. */
export function DebouncedInput({ value, onChange, label, isSearch = false, listOptions, maxLength = 100 }) {
  const [text, setText] = useState(value);
  const listId = useId();
  const onChangeRef = useRef(onChange);
  const reportedRef = useRef(value);
  onChangeRef.current = onChange;

  // Follow outside changes such as "Clear filters", but never overwrite what is being typed.
  useEffect(() => {
    if (value !== reportedRef.current) {
      reportedRef.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    const next = text.trim();
    if (next === reportedRef.current) return undefined;
    const timer = setTimeout(() => {
      reportedRef.current = next;
      onChangeRef.current(next);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className={classNames(styles.inputWrap, isSearch && styles.searchWrap)}>
      {isSearch && <SearchIcon size={16} />}
      <input
        type={isSearch ? "search" : "text"}
        className={styles.input}
        value={text}
        maxLength={maxLength}
        placeholder={label}
        aria-label={label}
        list={listOptions?.length ? listId : undefined}
        onChange={(event) => setText(event.target.value)}
      />
      {listOptions?.length > 0 && (
        <datalist id={listId}>
          {listOptions.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
      )}
    </div>
  );
}

export function FilterSelect({ label, ...props }) {
  return (
    <div className={styles.inputWrap}>
      <SelectInput aria-label={label} {...props} />
    </div>
  );
}

export const PRICE_OPTIONS = [
  { value: "true", label: "Free" },
  { value: "false", label: "Paid" },
];

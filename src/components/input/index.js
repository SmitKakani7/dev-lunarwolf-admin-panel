import React from "react";
import styles from "./input.module.scss";
import classNames from "classnames";
export default function Input({
  label,
  placeholder,
  smallInput,
  icon,
  text,
  bglight,
  leftSpaceRemove,
  type = "text",
  error,
  onIconClick,
  inputRef,
  onChange,
  onBlur,
  onKeyDown,
  ...rest
}) {
  const handleChange = (e) => {
    if (e && e.target) {
      let val = e.target.value;
      if (type === "email" || type === "password") {
        val = val.replace(/\s/g, "");
      } else {
        // Remove leading spaces immediately from all other fields
        val = val.replace(/^\s+/, "");
      }
      if (type !== "file") {
        e.target.value = val;
      }
    }
    if (onChange) onChange(e);
  };

  const handleBlur = (e) => {
    if (e && e.target && typeof e.target.value === "string") {
      if (type !== "file") {
        e.target.value = e.target.value.trim();
      }
    }
    if (onBlur) onBlur(e);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      const form = e.target.closest("form");
      if (form) {
        e.preventDefault();
        form.requestSubmit();
      }
    }
    if (onKeyDown) onKeyDown(e);
  };
  return (
    <div
      className={classNames(styles.input, smallInput ? styles.inputChange : "")}
    >
      <label>{label}</label>
      <div
        className={classNames(
          styles.relativeInput,
          text ? styles.inputRight : "",
          bglight ? styles.inputbgChange : "",
          leftSpaceRemove ? styles.leftSpacingRemove : "",
          icon ? styles.hasIcon : "",
        )}
      >
        {icon && (
          <div
            className={styles.iconAlignment}
            onClick={onIconClick}
            style={{ cursor: onIconClick ? "pointer" : "default" }}
          >
            <img src={icon} alt={icon} />
          </div>
        )}
        <input type={type} placeholder={placeholder} ref={inputRef} onChange={handleChange} onBlur={handleBlur} onKeyDown={handleKeyDown} {...rest} />
        {text && (
          <div className={styles.text}>
            <span>{text}</span>
          </div>
        )}
      </div>
      {error && <span className={styles.errorMessage}>{error}</span>}
    </div>
  );
}

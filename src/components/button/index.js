import React from "react";
import styles from "./button.module.scss";
import classNames from "classnames";
export default function Button({
  text,
  className,
  icon,
  onClick,
  type = "button",
  variant = "primary",
  rightIcon,
  disabled,
  isLoading,
}) {
  return (
    <div
      className={classNames(
        styles.button,
        variant === "danger" && styles.danger,
        className,
        icon ? styles.buttonIconAlignment : "",
        (disabled || isLoading) ? styles.disabled : ""
      )}
    >
      <button aria-label={text} onClick={onClick} type={type} disabled={disabled || isLoading}>
        {icon && rightIcon && !isLoading && <img src={icon} alt={icon} />}

        <span>{isLoading ? "Please wait..." : text}</span>
        {icon && !rightIcon && !isLoading && <img src={icon} alt={icon} />}
      </button>
    </div>
  );
}

import React from "react";
import Select from "react-select";
import styles from "./styledSelect.module.scss";

const StyledSelect = ({
  options = [],
  value,
  onChange,
  placeholder = "Select option",
  isDisabled = false,
  onBlur,
  error,
  paddingLeft = "16px",
  size = "medium",
  ...props
}) => {
  const isSmall = size === "small";
  const controlHeight = isSmall ? "38px" : "52px";
  const customFontSize = isSmall ? "14px" : "16px";
  const customPaddingLeft = isSmall ? "12px" : paddingLeft;
  const customPaddingRight = isSmall ? "12px" : "16px";
  const optionPadding = isSmall ? "8px 12px" : "12px 16px";

  const selectStyles = {
    control: (baseStyles, state) => ({
      ...baseStyles,
      minHeight: controlHeight,
      background: "var(--control-background)",
      border: state.isFocused ? "1px solid var(--primary)" : "1px solid var(--border-light)",
      fontSize: customFontSize,
      color: "var(--text-main)",
      paddingLeft: customPaddingLeft,
      paddingRight: customPaddingRight,
      outline: "none",
      boxShadow: state.isFocused ? "0 0 0 3px var(--primary-light)" : "none",
      transition: "border-color 150ms ease, box-shadow 150ms ease",
      borderRadius: "var(--control-radius)",
      ...(state.isDisabled && {
        background: "var(--bg-page)",
        cursor: "not-allowed",
        opacity: 0.6,
      }),
    }),
    valueContainer: (baseStyles) => ({
      ...baseStyles,
      padding: isSmall ? "0" : baseStyles.padding,
      minHeight: isSmall ? "36px" : "50px",
      maxHeight: "100px",
      overflowY: "auto",
    }),
    indicatorsContainer: (baseStyles) => ({
      ...baseStyles,
    }),
    placeholder: (baseStyles) => ({
      ...baseStyles,
      color: "var(--text-placeholder)",
      fontSize: customFontSize,
      fontWeight: 400,
    }),
    singleValue: (baseStyles) => ({
      ...baseStyles,
      color: "var(--text-main)",
      fontSize: customFontSize,
      fontWeight: 400,
    }),
    input: (baseStyles) => ({
      ...baseStyles,
      color: "var(--text-main)",
      fontSize: customFontSize,
      fontWeight: 400,
    }),
    menu: (baseStyles) => ({
      ...baseStyles,
      background: "var(--bg-surface)",
      border: "1px solid var(--border-light)",
      marginTop: "4px",
      borderRadius: "10px",
      boxShadow: "var(--popup-shadow)",
      overflow: "hidden",
    }),
    menuList: (baseStyles) => ({
      ...baseStyles,
      background: "var(--bg-surface)",
      padding: "4px",
    }),
    option: (baseStyles, state) => ({
      ...baseStyles,
      background: state.isSelected ? "var(--primary-light)" : state.isFocused ? "var(--bg-hover)" : "transparent",
      color: state.isSelected ? "var(--chart-accent)" : "var(--text-main)",
      fontSize: customFontSize,
      fontWeight: state.isSelected ? 600 : 400,
      padding: optionPadding,
      borderRadius: "6px",
      cursor: "pointer",
      "&:active": {
        background: "rgba(var(--primary-rgb), 0.25)",
      },
    }),
    indicatorSeparator: (baseStyles) => ({
      ...baseStyles,
      backgroundColor: "var(--bg-pressed)",
    }),
    dropdownIndicator: (baseStyles) => ({
      ...baseStyles,
      color: "var(--text-muted)",
      "&:hover": {
        color: "var(--primary)",
      },
      ...(isSmall && {
        padding: "4px 8px",
      }),
    }),
    clearIndicator: (baseStyles) => ({
      ...baseStyles,
      color: "var(--text-muted)",
      "&:hover": {
        color: "var(--primary)",
      },
      ...(isSmall && {
        padding: "4px 8px",
      }),
    }),
    menuPortal: (baseStyles) => ({
      ...baseStyles,
      zIndex: 9999,
    }),
  };

  return (
    <div className="styled-select-field">
      <Select
        options={options}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        isDisabled={isDisabled}
        onBlur={onBlur}
        styles={selectStyles}
        menuPortalTarget={typeof document !== "undefined" ? document.body : null}
        {...props}
      />
      {error && <span className={styles["styled-select-error"]}>{error}</span>}
    </div>
  );
};

export default StyledSelect;

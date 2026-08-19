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
      background: "#0f0f0f",
      border: state.isFocused ? "1px solid #E5B80B" : "1px solid #222222",
      fontSize: customFontSize,
      color: "#FFFFFF",
      paddingLeft: customPaddingLeft,
      paddingRight: customPaddingRight,
      outline: "none",
      boxShadow: state.isFocused ? "0 0 0 3px rgba(229, 184, 11, 0.25)" : "none",
      transition: ".2s ease-in-out",
      borderRadius: isSmall ? "8px" : "12px",
      ...(state.isDisabled && {
        background: "#050505",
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
      color: "#71717A",
      fontSize: customFontSize,
      fontWeight: 400,
    }),
    singleValue: (baseStyles) => ({
      ...baseStyles,
      color: "#FFFFFF",
      fontSize: customFontSize,
      fontWeight: 400,
    }),
    input: (baseStyles) => ({
      ...baseStyles,
      color: "#FFFFFF",
      fontSize: customFontSize,
      fontWeight: 400,
    }),
    menu: (baseStyles) => ({
      ...baseStyles,
      background: "#0a0a0a",
      border: "1px solid #262626",
      marginTop: "4px",
      borderRadius: "10px",
      boxShadow: "0 12px 30px rgba(0, 0, 0, 0.9), 0 0 20px rgba(229, 184, 11, 0.1)",
      overflow: "hidden",
    }),
    menuList: (baseStyles) => ({
      ...baseStyles,
      background: "#0a0a0a",
      padding: "4px",
    }),
    option: (baseStyles, state) => ({
      ...baseStyles,
      background: state.isSelected
        ? "linear-gradient(135deg, #F3C74D 0%, #E5B80B 50%, #C8960C 100%)"
        : state.isFocused
        ? "rgba(229, 184, 11, 0.14)"
        : "transparent",
      color: state.isSelected ? "#000000" : state.isFocused ? "#E5B80B" : "#FFFFFF",
      fontSize: customFontSize,
      fontWeight: state.isSelected ? 800 : 400,
      padding: optionPadding,
      borderRadius: "6px",
      cursor: "pointer",
      "&:active": {
        background: "rgba(229, 184, 11, 0.25)",
      },
    }),
    indicatorSeparator: (baseStyles) => ({
      ...baseStyles,
      backgroundColor: "#262626",
    }),
    dropdownIndicator: (baseStyles) => ({
      ...baseStyles,
      color: "#A1A1AA",
      "&:hover": {
        color: "#E5B80B",
      },
      ...(isSmall && {
        padding: "4px 8px",
      }),
    }),
    clearIndicator: (baseStyles) => ({
      ...baseStyles,
      color: "#A1A1AA",
      "&:hover": {
        color: "#E5B80B",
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

"use client";

import React, { useState, useRef, useEffect } from "react";
import styles from "./dropdown.module.scss";
import Image from "next/image";
import { createPortal } from "react-dom";

export default function Dropdown({ actions = [], onSelect, dark }) {
  const [isOpen, setIsOpen] = useState(false);
  const [openSub, setOpenSub] = useState(null);
  const [dropUp, setDropUp] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: -9999 });
  const dropdownRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      const clickedTrigger = dropdownRef.current && dropdownRef.current.contains(event.target);
      const clickedMenu = menuRef.current && menuRef.current.contains(event.target);
      if (!clickedTrigger && !clickedMenu) {
        setIsOpen(false);
        setOpenSub(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Decide whether to open upward after menu renders
  useEffect(() => {
    if (!isOpen || !dropdownRef.current) return;

    const updateDropUp = () => {
      const triggerRect = dropdownRef.current.getBoundingClientRect();
      const menuHeight = menuRef.current ? menuRef.current.offsetHeight : 180;
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - triggerRect.bottom;
      const spaceAbove = triggerRect.top;

      setDropUp(spaceBelow < menuHeight + 8 && spaceAbove > menuHeight + 8);
    };

    updateDropUp();

    window.addEventListener("scroll", updateDropUp, true);
    window.addEventListener("resize", updateDropUp);

    return () => {
      window.removeEventListener("scroll", updateDropUp, true);
      window.removeEventListener("resize", updateDropUp);
    };
  }, [isOpen]);

  // Update position whenever isOpen, dropUp, or window size/scroll changes
  useEffect(() => {
    if (!isOpen) return;

    const updatePosition = () => {
      if (!dropdownRef.current) return;
      const triggerRect = dropdownRef.current.getBoundingClientRect();
      const menuWidth = menuRef.current ? menuRef.current.offsetWidth : 160;
      const menuHeight = menuRef.current ? menuRef.current.offsetHeight : 180;

      // Align menu right with the trigger right
      let left = triggerRect.right - menuWidth + window.scrollX;
      left = Math.max(8, left); // prevent left overflow

      let top = 0;
      if (dropUp) {
        top = triggerRect.top - menuHeight - 4 + window.scrollY;
      } else {
        top = triggerRect.bottom + 4 + window.scrollY;
      }

      setCoords({ top, left });
    };

    // Run initially
    updatePosition();

    // Use requestAnimationFrame to make sure the menu has rendered and measured correctly
    const rafId = requestAnimationFrame(updatePosition);

    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [isOpen, dropUp]);

  const handleSelect = (key) => {
    onSelect?.(key);
    setIsOpen(false);
    setOpenSub(null);
  };

  const handleParentClick = (action) => {
    if (action.children?.length) {
      setOpenSub((prev) => (prev === action.key ? null : action.key));
    } else {
      handleSelect(action.key);
    }
  };

  const toggle = () => {
    setIsOpen((prev) => {
      if (!prev) {
        setDropUp(false); // reset before measuring
        setCoords({ top: 0, left: -9999 }); // hide initially to avoid flash
      }
      return !prev;
    });
    setOpenSub(null);
  };

  return (
    <div className={styles.dropdown} ref={dropdownRef}>
      <button
        type="button"
        className={dark ? styles.darkdropdownToggle : styles.dropdownToggle}
        onClick={toggle}
      >
        <span className={styles.dots}></span>
        <span className={styles.dots}></span>
        <span className={styles.dots}></span>
      </button>

      {isOpen && mounted && createPortal(
        <div
          ref={menuRef}
          className={`${styles.dropdownMenu} ${dropUp ? styles.dropUp : ""}`}
          style={{
            position: "absolute",
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            right: "auto",
            bottom: "auto",
          }}
        >
          {actions.map((action) => (
            <div key={action.key} className={styles.dropdownItemWrapper}>
              <button
                type="button"
                className={`${styles.dropdownItem} ${action.variant === "danger" ? styles.delete : ""} ${action.children?.length ? styles.hasChildren : ""}`}
                onClick={() => handleParentClick(action)}
              >
              {action?.icon &&  <Image alt={action.label} src={action.icon} className={styles.icon} width={18} height={18} />}
                <span>{action.label}</span>
                {action.children?.length && (
                  <span className={`${styles.chevron} ${openSub === action.key ? styles.chevronOpen : ""}`}>
                    ›
                  </span>
                )}
              </button>

              {action.children?.length && openSub === action.key && (
                <div className={styles.subMenu}>
                  {action.children.map((child) => (
                    <button
                      type="button"
                      key={child.key}
                      className={`${styles.subMenuItem} ${child.variant ? styles[child.variant] : ""}`}
                      onClick={() => handleSelect(child.key)}
                    >
                      {child.dot && <span className={`${styles.subDot} ${styles[child.dot]}`} />}
                      <span>{child.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

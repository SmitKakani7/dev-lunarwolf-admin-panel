import React, { useState, useEffect, useRef } from 'react';
import styles from './commonSearch.module.scss';
import SearchIcon from '@/icons/searchIcon';
import classNames from 'classnames';
import debounce from '@/utils/debounce';

export default function CommonSearch({ placeholder, widthfull, lightbg, value, onChange }) {
  const [localValue, setLocalValue] = useState(value || '');
  const lastPropagatedValue = useRef(value || '');

  // Keep local value in sync with external value prop (e.g. if cleared from outside)
  useEffect(() => {
    if (value !== lastPropagatedValue.current) {
      setLocalValue(value || '');
      lastPropagatedValue.current = value || '';
    }
  }, [value]);

  // Debounced callback to notify parent of changes
  const debouncedOnChange = useRef(
    debounce((val) => {
      lastPropagatedValue.current = val;
      if (onChange) {
        onChange({ target: { value: val } });
      }
    }, 300)
  ).current;

  // Clean up debounce timeout on unmount
  useEffect(() => {
    return () => {
      if (debouncedOnChange && debouncedOnChange.cancel) {
        debouncedOnChange.cancel();
      }
    };
  }, [debouncedOnChange]);

  const handleChange = (e) => {
    // Automatically trim leading spaces
    const trimmed = e.target.value.replace(/^\s+/, "");
    setLocalValue(trimmed);
    debouncedOnChange(trimmed);
  };

  return (
    <div className={classNames(styles.commonSearch, widthfull ? styles.widthfull : "", lightbg ? styles.lightbg : "")}>
      <input 
        type="text" 
        placeholder={placeholder} 
        value={localValue} 
        onChange={handleChange} 
        maxLength={100}
      />
      <div className={styles.icon}>
        <SearchIcon />
      </div>
    </div>
  );
}

import React from 'react'
import styles from './textarea.module.scss';
export default function Textarea({ label, placeholder, name, value, onChange, rows, error, ...rest }) {
    const handleChange = (e) => {
        onChange?.(e);
    };

    return (
        <div className={styles.textarea}>
            {label && <label>{label}</label>}
            <textarea placeholder={placeholder} name={name} value={value ?? ""} onChange={handleChange} rows={rows} {...rest} />
            {error && <span className={styles.errorMessage}>{error}</span>}
        </div>
    )
}

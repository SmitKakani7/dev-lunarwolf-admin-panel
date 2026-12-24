// src/utils/validation.js

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Accepts E.164 format (+919876543210) or plain digits (7–15)
export const PHONE_REGEX = /^\+?[0-9\s\-().]{7,20}$/;

/**
 * Validate an email address
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  if (!email) return false;
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Validate a phone number (7-15 digits, optional +)
 * @param {string} phone
 * @returns {boolean}
 */
export function isValidPhone(phone) {
  if (!phone) return false;
  return PHONE_REGEX.test(phone.trim());
}

/**
 * Clean/trim inputs for form submission
 * @param {Object} formData
 * @returns {Object} cleaned form data
 */
export function cleanFormData(formData) {
  const cleaned = {};
  for (const [key, value] of Object.entries(formData)) {
    if (typeof value === 'string') {
      cleaned[key] = value.trim() || null;
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

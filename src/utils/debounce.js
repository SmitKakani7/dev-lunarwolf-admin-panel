// src/utils/debounce.js

/**
 * Simple debounce utility.
 * @param {Function} fn Function to debounce
 * @param {number} delay Delay in ms (default 300)
 * @returns {Function} Debounced function
 */
export default function debounce(fn, delay = 300) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
  debounced.cancel = () => {
    clearTimeout(timer);
  };
  return debounced;
}

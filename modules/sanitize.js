/**
 * ArenaFlow - Input Sanitization Utilities
 * Provides safe DOM construction helpers to prevent XSS.
 * NEVER use innerHTML with user-supplied data — use these functions instead.
 */

/**
 * Creates a DOM element safely with attributes and optional text content.
 * Sets text via textContent (never innerHTML) to prevent XSS.
 *
 * @param {string} tag - HTML tag name.
 * @param {Object} [attrs={}] - Attribute key-value map. Use 'className' for class.
 * @param {string|null} [text=null] - Text content (XSS-safe via textContent).
 * @returns {HTMLElement}
 */
export function el(tag, attrs = {}, text = null) {
  const element = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'className') {
      element.className = String(val);
    } else if (key === 'style' && typeof val === 'object') {
      Object.assign(element.style, val);
    } else {
      element.setAttribute(key, String(val));
    }
  }
  if (text !== null) {
    element.textContent = String(text);
  }
  return element;
}

/**
 * Truncates a string to a maximum safe length.
 * @param {string} str
 * @param {number} [max=500]
 * @returns {string}
 */
export function truncate(str, max = 500) {
  return String(str).substring(0, max);
}

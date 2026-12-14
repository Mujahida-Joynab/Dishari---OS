import { DishariError } from './http.js';

/** Step 1 §8.2. Parse detached HTML. Never insert backend nodes into the live page.
 * @param {string} text Response markup.
 * @returns {Document} Detached document.
 * @throws {DishariError} parse for blank, non-markup or unreadable input. No retry.
 */
export function parseHTML(text) {
  try {
    if (typeof text === 'string' && /<[a-z][^>]*>/i.test(text))
      return new DOMParser().parseFromString(text, 'text/html');
  } catch (cause) { throw new DishariError('parse', 'error.parse', {cause}); }
  throw new DishariError('parse', 'error.parse');
}

/** Step 1 §9.1. Extract text, including nested content in registration errors.
 * @param {Document|Element} doc Search root.
 * @param {string} selector CSS selector.
 * @returns {string|null} Trimmed text or null if absent.
 * @throws {DishariError} parse for invalid selectors or roots. No retry.
 */
export function selectText(doc, selector) {
  try { return doc.querySelector(selector)?.textContent.trim() ?? null; }
  catch (cause) { throw new DishariError('parse', 'error.parse', {cause}); }
}

/** Step 1 §9.1. Collect matching controls or list rows.
 * @param {Document|Element} doc Search root.
 * @param {string} selector CSS selector.
 * @returns {Element[]} All matches in document order, possibly empty.
 * @throws {DishariError} parse for invalid selectors or roots. No retry.
 */
export function selectAll(doc, selector) {
  try { return Array.from(doc.querySelectorAll(selector)); }
  catch (cause) { throw new DishariError('parse', 'error.parse', {cause}); }
}

/** Step 1 §§2.2–2.3, 4.8. Extract successful fields. Add clicked button values separately.
 * @param {HTMLFormElement} form Backend form.
 * @returns {Record<string,string|File|Array<string|File>>} Repeated names become arrays.
 * @throws {DishariError} parse for invalid forms. No retry.
 */
export function formFields(form) {
  try {
    if (form?.localName !== 'form') throw new DishariError('parse', 'error.parse');
    const fields = Object.create(null);
    for (const [name, value] of new FormData(form)) {
      fields[name] = name in fields ? [].concat(fields[name], value) : value;
    }
    return fields;
  } catch (cause) { throw new DishariError('parse', 'error.parse', {cause}); }
}

/** Step 1 §§2.2, 4.1. Registration also has both controls, so callers must
 * distinguish intentional public forms from protected responses.
 * @param {Document} doc Parsed response.
 * @param {string|URL} finalUrl URL after redirects.
 * @returns {boolean} Login path or both credential controls detected.
 * @throws {DishariError} parse for an invalid document. No retry.
 */
export function detectLoginPage(doc, finalUrl) {
  return /(?:^|\/)login\.php$/i.test(String(finalUrl).split(/[?#]/)[0]) ||
    (selectAll(doc, 'input[name="email"]').length > 0 &&
     selectAll(doc, 'input[name="password"]').length > 0);
}

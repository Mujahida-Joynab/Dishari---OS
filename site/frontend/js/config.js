import { DishariError } from './http.js';

// Resolve the installation
// directory from this module even on nested views and subdirectory deployments.
export const APP_ROOT = new URL('../../', import.meta.url).href;
export const DEV_MODE = typeof location !== 'undefined' &&
  (location.hostname === 'localhost' || location.hostname === '127.0.0.1');
export const LOW_DATA_DEFAULT = false;

/** Step 1 §4.3. Read the local choice, falling back safely when storage is blocked.
 * @param {void} [none] No arguments.
 * @returns {boolean} Low-data mode. No retries or storage writes.
 */
export function isLowDataEnabled() {
  try {
    const value = localStorage.getItem('dishari.lowData');
    if (value === '1' || value === 'true') return true;
    if (value === '0' || value === 'false') return false;
  } catch { /* Storage is optional. */ }
  return LOW_DATA_DEFAULT;
}

/** Step 1 §8.3. Run once at browser startup. No retries.
 * @param {void} [none] No arguments.
 * @returns {Promise<void>} Resolves after a successful same-origin probe.
 * @throws {DishariError} transport for missing browser, network, origin or HTTP failure.
 */
export async function assertSameOrigin() {
  try {
    if (typeof window === 'undefined' || !window.document ||
        new URL(APP_ROOT).origin !== window.location.origin) {
      throw new DishariError('transport', 'error.origin');
    }
    const response = await fetch(APP_ROOT, { credentials: 'same-origin', redirect: 'follow' });
    if (response.redirected && new URL(response.url).origin !== window.location.origin)
      throw new DishariError('transport', 'error.origin');
    if (response.ok === false) throw new DishariError('transport', 'error.http', {status: response.status});
  } catch (cause) {
    if (cause instanceof DishariError) throw cause;
    throw new DishariError('transport', 'error.network', {cause});
  }
}

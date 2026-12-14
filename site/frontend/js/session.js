import { APP_ROOT } from './config.js';
import { DishariError, getPage } from './http.js';
import { selectAll } from './html.js';

/** @typedef {'student'|'teacher'|'employer'|'admin'} Role */
const roles = new Set(['student','teacher','employer','admin']);

/** Step 1 §3.1. Read the dashboard anchor from the entry page once.
 * @param {void} [none] No arguments.
 * @returns {Promise<Role|'anonymous'>} Anonymous only on a recognizable public home.
 * @throws {DishariError} Propagates HTTP, transport, auth and page errors. Unexpected HTML is parse.
 */
export async function currentRole() {
  const {doc, finalUrl} = await getPage(APP_ROOT);
  const targets = new Set();
  for (const link of selectAll(doc, 'a[href]')) {
    try { targets.add(new URL(link.getAttribute('href'), finalUrl).href.split(/[?#]/)[0]); }
    catch { /* Ignore malformed unrelated links. */ }
  }
  const matches = [...roles].filter(role => targets.has(new URL(role + '/dashboard.php', APP_ROOT).href));
  if (matches.length === 1) return matches[0];
  if (!matches.length && targets.has(new URL('student/login.php', APP_ROOT).href)) return 'anonymous';
  throw new DishariError('parse', 'error.home');
}

/** Step 1 §§2.6, 4.1. Check the rendered role once. Server authorization remains authoritative.
 * @param {Role} expectedRole Required role.
 * @returns {Promise<Role>} Matching role.
 * @throws {DishariError} validation for unknown roles, auth-redirect on mismatch or currentRole failures.
 */
export async function requireRole(expectedRole) {
  if (!roles.has(expectedRole)) throw new DishariError('validation', 'error.role');
  const actual = await currentRole();
  if (actual !== expectedRole) throw new DishariError('auth-redirect', 'error.auth', {actual});
  return actual;
}

/** Step 1 §2.5. GET logout once. Confirm redirect to the role login page.
 * @param {Role} role Current role.
 * @returns {Promise<void>} Resolves after a confirmed sign-out.
 * @throws {DishariError} validation, transport, auth-redirect, db, string, silent or parse. No retry.
 */
export async function logout(role) {
  if (!roles.has(role)) throw new DishariError('validation', 'error.role');
  const page = await getPage(role + '/logout.php');
  if (!page.redirected || !page.doc.querySelector('input[name="password"]'))
    throw new DishariError('silent', 'error.silent');
}

/** Step 1 §§8.2, 9.3. Navigate on authentication failure only. Never retry.
 * @param {unknown} error Caught failure.
 * @param {Role} fallbackRole Login role for the next view.
 * @returns {void} Starts browser navigation on session loss.
 * @throws {unknown} Non-auth errors unchanged. Invalid roles or navigation failures use DishariError.
 */
export function assertSessionFresh(error, fallbackRole) {
  if (!(error instanceof DishariError) || error.kind !== 'auth-redirect') throw error;
  if (!roles.has(fallbackRole)) throw new DishariError('validation', 'error.role');
  try {
    const login = new URL('../auth/login.html', import.meta.url);
    login.searchParams.set('role', fallbackRole);
    window.location.assign(login.href);
  } catch (cause) { throw new DishariError('transport', 'error.network', {cause}); }
}

/** @deprecated Step 1 §6.1, §9.2. Verification could disclose identity before consent. Never retry.
 * @param {unknown} [input] Ignored. No request is sent.
 * @returns {never} No supported result.
 * @throws {DishariError} Always not-implemented.
 */
export function verifyCandidatePreConsent(input) {
  throw new DishariError('not-implemented', 'Step 1 §6.1, §9.2 (employer/dashboard.php). Verification could disclose identity before consent.');
}

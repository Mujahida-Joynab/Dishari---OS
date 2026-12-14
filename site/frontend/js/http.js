import { APP_ROOT } from './config.js';
import { parseHTML, selectAll, selectText, detectLoginPage } from './html.js';
import { t } from './i18n.js';

/** @typedef {'validation'|'string'|'db'|'auth-redirect'|'silent'|'transport'|'parse'|'not-implemented'} ErrorKind */
/** @typedef {{doc:Document,finalUrl:string,status:number,redirected:boolean,feedback:string|null}} Page */
/** @typedef {Record<string,string|number|boolean|Array<string|number>>|URLSearchParams|FormData} Fields */
/** @typedef {{signal?:AbortSignal,retry?:boolean}} Options */

/** Step 1 §9.3. Backend text is plain text, never markup. No implicit retry. */
export class DishariError extends Error {
  /** Step 1 §9.3. Preserve explicit server messages and diagnostic metadata.
   * @param {ErrorKind} kind Failure category.
   * @param {string} message Translation key or literal diagnostic.
   * @param {object} [details] Cause, status, messages or final URL.
   * @returns {DishariError} Normalized failure. No retry or I/O.
   * @throws {never} Constructs a failure without dispatching it.
   */
  constructor(kind, message, details = {}) {
    const key = !details.backend && message.startsWith('error.') ? message : null;
    super(key ? t(key, details) : message);
    this.name = 'DishariError';
    this.kind = kind;
    this.key = key;
    Object.assign(this, details);
  }
}

/** Step 1 §§2.2, 4.8. Append repeated fields without dropping zero values.
 * @param {FormData|URLSearchParams} target Encoded destination.
 * @param {Fields|Record<string,Blob>} values Submitted values.
 * @returns {FormData|URLSearchParams} Populated target. No retry.
 * @throws {DishariError} validation on invalid field encoding.
 */
function encode(target, values) {
  try {
    const pairs = values instanceof FormData || values instanceof URLSearchParams
      ? values.entries() : Object.entries(values);
    for (const [name, raw] of pairs) {
      for (const value of Array.isArray(raw) ? raw : [raw]) {
        if (value == null) continue;
        if (value instanceof Blob && !(target instanceof FormData))
          throw new DishariError('validation', 'error.fields');
        target.append(name, value);
      }
    }
    return target;
  } catch (cause) { throw new DishariError('validation', 'error.fields', {cause}); }
}

/** Step 1 §§2.2–2.5, 4.3–4.4, 9.3. Inspect actual PHP banners and redirects.
 * @param {Page} page Parsed response.
 * @param {URL} requested Initial target.
 * @param {boolean} posted Whether a POST needs confirmation.
 * @returns {Page} Page with optional flash text. No retry.
 * @throws {DishariError} validation, string, auth-redirect, silent or parse.
 */
function inspect(page, requested, posted) {
  const {doc, finalUrl} = page;
  const path = requested.pathname;
  const end = new URL(finalUrl).pathname;
  const publicForm = /\/(login|register)\.php$/.test(path);
  const signingOut = path.endsWith('/logout.php');
  const login = detectLoginPage(doc, finalUrl);
  const expectedLogin = path.replace(/logout\.php$/, 'login.php');
  if (login && !(publicForm && end === path) && !(signingOut && end === expectedLogin))
    throw new DishariError('auth-redirect', 'error.auth', {finalUrl});
  const messages = selectAll(doc, '.alert-box li, .error-box li, .err li')
    .map(item => item.textContent.trim()).filter(Boolean);
  if (messages.length)
    throw new DishariError('validation', messages.join('\n'), {backend:true, messages});
  const error = selectText(doc, '.error-msg, .error-banner, div.err, .error-box, .alert-box');
  if (error) throw new DishariError('string', error, {backend:true});
  page.feedback = selectText(doc, '.flash, .notice');
  if (signingOut && end !== expectedLogin) throw new DishariError('silent', 'error.silent');
  if (posted || (publicForm && requested.searchParams.get('demo') === '1')) {
    const dashboard = path.replace(/(login|register)\.php$/, 'dashboard.php');
    const confirmed = page.redirected && end === dashboard &&
      (publicForm || path.endsWith('/dashboard.php'));
    if (!confirmed && !page.feedback) throw new DishariError('silent', 'error.silent');
  }
  return page;
}

/** Step 1 §§3.2, 8.1–8.3, 9.3. One same-origin request, no retries.
 * @param {string|URL} path App-relative PHP path.
 * @param {Fields} query Query values.
 * @param {URLSearchParams|FormData|null} body Null selects GET.
 * @param {Options} options Request cancellation.
 * @returns {Promise<Page>} Parsed HTML and final response metadata.
 * @throws {DishariError} transport, db, parse or a failure reported by inspect.
 */
async function request(path, query, body, options) {
  let url, response, text;
  try {
    url = new URL(path, APP_ROOT);
    const root = new URL(APP_ROOT);
    if (url.origin !== root.origin || url.origin !== window.location.origin ||
        !url.pathname.startsWith(root.pathname) || url.username || url.password)
      throw new DishariError('transport', 'error.origin', {retryable:false});
    encode(url.searchParams, query);
    response = await fetch(url, {
      method: body ? 'POST' : 'GET', body, credentials:'same-origin',
      mode:'same-origin', redirect:'follow', cache:'no-store', signal:options.signal
    });
    if (new URL(response.url || url.href).origin !== root.origin)
      throw new DishariError('transport', 'error.origin', {retryable:false});
    text = await response.text();
  } catch (cause) {
    if (cause instanceof DishariError) throw cause;
    throw new DishariError('transport', 'error.network', {cause, retryable: cause?.name !== 'AbortError'});
  }
  const status = response.status;
  const finalUrl = response.url || url.href;
  if (status === 401 || status === 403)
    throw new DishariError('auth-redirect', 'error.auth', {status, finalUrl});
  if (/^\s*Database connection failed for/i.test(text)) {
    const message = /<strong>/i.test(text) ? parseHTML(text).body.textContent.trim() : text.trim();
    throw new DishariError('db', message, {status, backend:true});
  }
  if (!response.ok)
    throw new DishariError('transport', 'error.http', {status, retryable:status >= 500});
  if (!text.trim()) throw new DishariError('silent', 'error.silent');
  if (!/^\s*</.test(text)) throw new DishariError('parse', 'error.parse');
  try {
    const doc = parseHTML(text);
    if (!doc.body.childElementCount) throw new DishariError('parse', 'error.parse');
    return inspect({doc, status, finalUrl, redirected:response.redirected, feedback:null}, url, !!body);
  } catch (cause) {
    if (cause instanceof DishariError) throw cause;
    throw new DishariError('parse', 'error.parse', {cause});
  }
}

/** Step 1 §§3.1, 8.2. GET once, including side-effecting demo and logout links.
 * @param {string|URL} path App-relative page.
 * @param {Fields} [query] Query parameters.
 * @param {Options} [options] Optional signal.
 * @returns {Promise<Page>} Detached HTML and redirect metadata.
 * @throws {DishariError} transport, auth-redirect, validation, string, db, silent or parse.
 */
export function getPage(path, query = {}, options = {}) {
  return request(path, query, null, options);
}

/** Step 1 §§2.2, 9.6. Form POST. One transport retry only when explicitly
 * enabled for replay-safe forms. Never repeat an aborted or rejected origin request.
 * @param {string|URL} path PHP form target.
 * @param {Fields} fields URL-encoded controls.
 * @param {Options} [options] Set retry:true only when replay is safe.
 * @returns {Promise<Page>} Confirmed page, including dashboard redirects.
 * @throws {DishariError} transport, auth-redirect, validation, string, db, silent or parse.
 */
export async function postForm(path, fields, options = {}) {
  const body = encode(new URLSearchParams(), fields);
  try { return await request(path, {}, body, options); }
  catch (error) {
    if (options?.retry !== true || error.kind !== 'transport' ||
        error.retryable === false || options.signal?.aborted) throw error;
    return request(path, {}, body, options);
  }
}

/** Step 1 §4.8. Multipart POST, no automatic retries. Let the browser set the boundary.
 * @param {string|URL} path student/snap_solve.php.
 * @param {Fields} fields action, solution_steps and optional concept_id.
 * @param {Record<string,Blob>} [files] Optional work_photo.
 * @returns {Promise<Page>} HTML analysis. A flash does not confirm photo storage.
 * @throws {DishariError} transport, auth-redirect, validation, string, db, silent or parse.
 */
export async function postMultipart(path, fields, files = {}) {
  const body = encode(new FormData(), fields);
  return request(path, {}, encode(body, files), {});
}

/** Step 1 §§4.7, 9.6. Exactly one form POST. Inspect persisted state before manual retry.
 * @param {string|URL} path Action page.
 * @param {Fields} fields Complete submission including the action discriminator.
 * @returns {Promise<Page>} Server response with confirmation.
 * @throws {DishariError} All form failures carry retryAfterHint set to manual.
 */
export async function postMutation(path, fields) {
  try { return await postForm(path, fields, {retry:false}); }
  catch (cause) {
    const error = cause instanceof DishariError ? cause : new DishariError('parse', 'error.parse', {cause});
    error.retryAfterHint = 'manual';
    throw error;
  }
}

/** @deprecated Step 1 §4.4. Question submission is unavailable. Never retry.
 * @param {unknown} [input] Ignored. No request is sent.
 * @returns {never} No supported result.
 * @throws {DishariError} Always not-implemented.
 */
export function submitTutorQuestion(input) {
  throw new DishariError('not-implemented', 'Step 1 §4.4 (student/api_tutor.php). Question submission is unavailable.');
}

/** @deprecated Step 1 §4.4, §9.2. Tutor preference saving is unavailable. Never retry.
 * @param {unknown} [input] Ignored. No request is sent.
 * @returns {never} No supported result.
 * @throws {DishariError} Always not-implemented.
 */
export function saveTutorPreference(input) {
  throw new DishariError('not-implemented', 'Step 1 §4.4, §9.2 (student/api_tutor.php). Tutor preference saving is unavailable.');
}

/** @deprecated Step 1 §4.4, §9.2. Offline synchronization is unavailable. Never retry.
 * @param {unknown} [input] Ignored. No request is sent.
 * @returns {never} No supported result.
 * @throws {DishariError} Always not-implemented.
 */
export function syncTutorOfflineMessages(input) {
  throw new DishariError('not-implemented', 'Step 1 §4.4, §9.2 (student/api_tutor.php). Offline synchronization is unavailable.');
}

/** @deprecated Step 1 §2.4, §9.2. Passport verification is unavailable. Never retry.
 * @param {unknown} [input] Ignored. No request is sent.
 * @returns {never} No supported result.
 * @throws {DishariError} Always not-implemented.
 */
export function checkPassportVerification(input) {
  throw new DishariError('not-implemented', 'Step 1 §2.4, §9.2 (missing root verify.php and broken student/config/db.php include in student/verify.php). Passport verification is unavailable.');
}

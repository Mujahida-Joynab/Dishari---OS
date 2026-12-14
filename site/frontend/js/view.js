import { APP_ROOT } from './config.js';
import { getLocale, setLocale, t } from './i18n.js';
import { selectAll } from './html.js';

export const roles = ['student', 'teacher', 'employer', 'admin'];
export const byId = id => document.getElementById(id);
export const front = path => new URL('frontend/' + path, APP_ROOT).href;
export const requestedRole = () => new URLSearchParams(location.search).get('role');

export function translate(node, key) {
  node.dataset.i18n = key;
  node.textContent = t(key);
  return node;
}

export function showError(block, err, retry) {
  const message = document.createElement('p');
  message.className = 'error';
  message.textContent = err.message;
  const button = translate(document.createElement('button'), 'retry');
  button.type = 'button';
  button.addEventListener('click', retry);
  block.replaceChildren(message, button);
  block.hidden = false;
}

export function clearError(block) {
  block.hidden = true;
  block.replaceChildren();
}

export function validRole(role) {
  if (roles.includes(role)) return true;
  // Retry is not applicable: the fix is navigation. The link back to the entry view is the retry equivalent.
  byId('role-error').hidden = false;
  return false;
}

// The theme is independent of the student-only low-data preference.
function mountTheme(root) {
  const key = 'dishari.theme';
  const label = document.createElement('label');
  label.className = 'theme-choice';
  const control = document.createElement('input');
  control.type = 'checkbox';
  control.id = 'theme-toggle';
  control.setAttribute('role', 'switch');
  const track = document.createElement('span');
  track.className = 'theme-track';
  track.setAttribute('aria-hidden', 'true');
  const caption = document.createElement('span');
  // The existing dictionaries have no theme key. Keep the same fallback policy.
  function updateCaption() {
    caption.textContent = getLocale() === 'bn' ? 'ডার্ক মোড' : 'Dark mode';
  }
  updateCaption();
  document.addEventListener('i18n:change', updateCaption);
  label.append(control, track, caption);
  byId('preferences').append(label);
  let theme = 'light';
  try {
    if (localStorage.getItem(key) === 'dark') theme = 'dark';
  } catch { /* Storage can be unavailable in private browsing. */ }
  root.dataset.theme = theme;
  control.checked = theme === 'dark';
  control.addEventListener('change', () => {
    root.dataset.theme = control.checked ? 'dark' : 'light';
    try { localStorage.setItem(key, root.dataset.theme); }
    catch { /* Keep the switch usable for this page. */ }
  });
}

// In-place translation preserves text input, selections, errors and in-flight requests.
export function mount(lowData, start) {
  const root = document.documentElement;
  const toggle = byId('low-data');
  const lang = byId('language');
  const failure = byId('language-error');
  const status = byId('language-loading');
  root.dataset.lowData = lowData ? '1' : '0';
  mountTheme(root);
  toggle.checked = lowData;
  toggle.addEventListener('click', () => {
    root.dataset.lowData = root.dataset.lowData === '1' ? '0' : '1';
  });
  byId('home').href = front('entry/index.html');
  const choices = ['en', 'bn', 'hi', 'ccp', 'mhq', 'trp', 'sat', 'grt'];
  for (const code of choices) {
    const option = document.createElement('option');
    option.value = code;
    option.dataset.i18n = 'lang.' + code;
    lang.append(option);
  }
  document.addEventListener('i18n:change', () => {
    for (const node of selectAll(document, '[data-i18n]')) {
      node.textContent = t(node.dataset.i18n);
    }
    lang.value = getLocale();
  });
  let ready = false;
  async function changeLanguage(code) {
    clearError(failure);
    lang.disabled = true;
    status.hidden = !ready;
    try {
      await setLocale(code);
    } catch (err) {
      lang.value = getLocale();
      showError(failure, err, () => changeLanguage(code));
      return;
    } finally {
      lang.disabled = false;
      status.hidden = true;
    }
    if (!ready) {
      ready = true;
      byId('preferences').hidden = false;
      byId('content').hidden = false;
      start();
    }
  }
  lang.addEventListener('change', () => changeLanguage(lang.value));
  return changeLanguage('en');
}

// Executes synchronously in <head> to apply the initial color scheme before paint.
(() => {
  const STORAGE_KEY = 'theme';
  const META_COLORS = Object.freeze({
    light: '#f3f6f5', // matches --bg in css/base.css
    dark: '#0f1f23',
  });
  const TOGGLE_LABELS = Object.freeze({
    light: 'Zu dunklem Modus wechseln',
    dark: 'Zu hellem Modus wechseln',
  });

  const colorQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function readSavedMode() {
    try {
      const value = window.localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function saveMode(mode) {
    try {
      window.localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Storage can be blocked in restricted/private contexts; ignore silently.
    }
  }

  function resolveMode() {
    return readSavedMode() ?? (colorQuery.matches ? 'dark' : 'light');
  }

  function syncDocumentTheme(mode) {
    document.documentElement.dataset.theme = mode;
    const color = META_COLORS[mode];
    document.querySelectorAll('meta[name="theme-color"]').forEach((tag) => {
      tag.content = color;
    });
    const toggle = document.querySelector('[data-mode-switch]');
    if (toggle) {
      toggle.setAttribute('aria-label', TOGGLE_LABELS[mode]);
    }
  }

  function attachToggle() {
    const mode = resolveMode();
    syncDocumentTheme(mode);
    const toggle = document.querySelector('[data-mode-switch]');
    if (!toggle) return;

    toggle.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      saveMode(next);
      syncDocumentTheme(next);
    });
  }

  syncDocumentTheme(resolveMode());
  colorQuery.addEventListener('change', () => syncDocumentTheme(resolveMode()));

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachToggle, { once: true });
  } else {
    attachToggle();
  }
})();

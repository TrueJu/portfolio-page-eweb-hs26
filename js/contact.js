import { fields, mailtoLink, validate } from './validation.js';

const TARGET_ADDRESS = 'kontakt@widmerwebsites.ch';

export function initContactForm(form) {
  const feedback = form.querySelector('[data-contact-feedback]');
  const counter = form.querySelector('[data-char-count]');
  const messageInput = form.elements.namedItem('message');
  const errorNodes = new Map(
    fields.map((key) => [key, document.getElementById(`${key}-msg`)]),
  );

  function refreshFieldError(key) {
    const control = form.elements.namedItem(key);
    const problem = validate(key, control.value);
    errorNodes.get(key).textContent = problem;
    control.setAttribute('aria-invalid', problem ? 'true' : 'false');
    return problem === '';
  }

  function refreshCounter() {
    counter.textContent = `${messageInput.value.length} von ${messageInput.maxLength} Zeichen`;
  }

  function isTrackedField(target) {
    return target instanceof HTMLElement && errorNodes.has(target.getAttribute('name'));
  }

  form.addEventListener('focusout', ({ target }) => {
    if (!isTrackedField(target) || !target.value) return;
    refreshFieldError(target.name);
  });

  form.addEventListener('input', ({ target }) => {
    if (target === messageInput) refreshCounter();
    if (isTrackedField(target) && target.getAttribute('aria-invalid') === 'true') {
      refreshFieldError(target.name);
    }
  });

  // Browsers may repopulate form state via bfcache without firing input events.
  window.addEventListener('pageshow', refreshCounter);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const failedKeys = fields.filter((key) => !refreshFieldError(key));
    if (failedKeys.length > 0) {
      feedback.textContent = '';
      form.elements.namedItem(failedKeys[0]).focus();
      return;
    }

    const entries = Object.fromEntries(new FormData(form));
    window.location.href = mailtoLink(TARGET_ADDRESS, entries);
    feedback.textContent = `Kein Mailprogramm gestartet? Du erreichst mich direkt unter ${TARGET_ADDRESS}.`;
  });
}

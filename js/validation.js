const EMAIL_SYNTAX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const requireText = (message) => (value) => (value.length > 0 ? '' : message);
const requirePattern = (pattern, message) => (value) => (pattern.test(value) ? '' : message);
const requireMinLength = (min, message) => (value) => (value.length >= min ? '' : message);

const VALIDATORS = new Map([
  ['name', [
    requireText('Es fehlt noch dein Name.'),
  ]],
  ['email', [
    requireText('Eine E-Mail-Adresse wird benötigt.'),
    requirePattern(EMAIL_SYNTAX, 'Diese E-Mail-Adresse sieht ungültig aus (z. B. hallo@beispiel.ch).'),
  ]],
  ['message', [
    requireText('Das Nachrichtenfeld darf nicht leer sein.'),
    requireMinLength(10, 'Die Nachricht ist zu kurz (mindestens 10 Zeichen).'),
  ]],
]);

export const fields = [...VALIDATORS.keys()];

export function validate(fieldName, rawValue) {
  const checks = VALIDATORS.get(fieldName);
  if (!checks) throw new RangeError(`Unknown form field: ${fieldName}`);
  const normalized = rawValue.trim();
  for (const check of checks) {
    const failure = check(normalized);
    if (failure) return failure;
  }
  return '';
}

export function mailtoLink(address, payload) {
  const senderName = payload.name.trim();
  const senderEmail = payload.email.trim();
  const text = payload.message.trim();
  const params = [
    ['subject', `Nachricht von ${senderName}`],
    ['body', `${text}\n\n${senderName}\n${senderEmail}`],
  ];
  const query = params
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  return `mailto:${address}?${query}`;
}

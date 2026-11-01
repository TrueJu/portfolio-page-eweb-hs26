const date = new Intl.DateTimeFormat('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });
const month = new Intl.DateTimeFormat('de-CH', { month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('de-CH', { hour: '2-digit', minute: '2-digit' });
const number = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 0 });

export const formatDate = (value) => date.format(new Date(value));
export const formatMonth = (value) => month.format(new Date(value));
export const formatTime = (value) => time.format(new Date(value));

export function formatBytes(bytes) {
  return bytes < 1000 ? `${bytes} B` : `${number.format(bytes / 1000)} kB`;
}

export function plural(count, one, many) {
  const word = count === 1 ? one : many;
  return `${count} ${word}`;
}

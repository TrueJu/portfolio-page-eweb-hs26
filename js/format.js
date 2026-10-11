const month = new Intl.DateTimeFormat('de-CH', { month: 'short', year: 'numeric' });

export const formatMonth = (value) => month.format(new Date(value));

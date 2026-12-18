/** Locale-aware formatting. Screens round; the maths never does. */
const MINUS = '\u2212';

// pt-PT groups thousands with a space and only from 5 digits; the design writes "2.512".
const numberLocale = (locale: string) => (locale.startsWith('pt') ? 'pt-BR' : locale);

export const formatNumber = (value: number, locale: string, digits = 1): string =>
  value.toLocaleString(numberLocale(locale), { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** "+2,4", "−1,4" or "=" when it rounds to nothing. */
export function formatSigned(value: number, locale: string, digits = 1): string {
  const text = formatNumber(Math.abs(value), locale, digits);
  if (Number(text.replace(/\D/g, '')) === 0) return '=';
  return (value > 0 ? '+' : MINUS) + text;
}

/** Fraction → "−45%" / "+102%". */
export const formatPercent = (fraction: number, locale: string): string => {
  const signed = formatSigned(fraction * 100, locale, 0);
  return signed === '=' ? '0%' : `${signed}%`;
};

const utcDate = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00Z`);
const part = (day: string, locale: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(utcDate(day)).replace('.', '');

/** "dez" / "Dec" */
export const formatMonthShort = (day: string, locale: string): string => part(day, locale, { month: 'short' });

/** "dezembro" / "December" */
export const formatMonth = (day: string, locale: string): string => part(day, locale, { month: 'long' });

/** "15 dez" / "15 Dec" */
export const formatDay = (day: string, locale: string): string => `${Number(day.slice(8, 10))} ${formatMonthShort(day, locale)}`;

/** "qua 16 dez" / "Wed 16 Dec" */
export const formatWeekday = (day: string, locale: string): string =>
  `${part(day, locale, { weekday: 'short' }).slice(0, 3)} ${formatDay(day, locale)}`;

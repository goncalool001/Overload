import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { formatDay, formatMonth, formatMonthShort, formatNumber, formatPercent, formatSigned, formatWeekday } from '@/utils/format';

/** Formatters bound to the current language. */
export function useFormatters() {
  const { i18n } = useTranslation();
  const locale = i18n.language;
  return useMemo(
    () => ({
      number: (value: number, digits?: number) => formatNumber(value, locale, digits),
      signed: (value: number, digits?: number) => formatSigned(value, locale, digits),
      percent: (fraction: number) => formatPercent(fraction, locale),
      kg: (value: number, digits = 1) => `${formatNumber(value, locale, digits)} kg`,
      /** kg → "17,4 t" */
      tonnes: (kg: number) => `${formatNumber(kg / 1000, locale)} t`,
      day: (day: string) => formatDay(day, locale),
      weekday: (day: string) => formatWeekday(day, locale),
      month: (day: string) => formatMonth(day, locale),
      monthShort: (day: string) => formatMonthShort(day, locale),
      /** ISO timestamp → local "07:52" */
      time: (iso: string) => new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }),
    }),
    [locale],
  );
}

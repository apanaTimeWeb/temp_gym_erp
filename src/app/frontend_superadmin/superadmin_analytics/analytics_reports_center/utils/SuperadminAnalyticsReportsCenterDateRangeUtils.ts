// RESPONSIBILITY: Calculates and formats Reports date preset boundaries for URL/API query values. No JSX or network calls.
import { format as formatDateFns, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

/** Returns YYYY-MM-DD bounds for a Reports date preset. */
export function getSuperadminAnalyticsReportsPresetRange(preset: string, now = new Date()): { from: string; to: string } {
  const year = now.getFullYear();
  const month = now.getMonth();
  const format = (date: Date): string => {
    const targetYear = date.getFullYear();
    const targetMonth = String(date.getMonth() + 1).padStart(2, '0');
    const targetDay = String(date.getDate()).padStart(2, '0');
    return `${targetYear}-${targetMonth}-${targetDay}`;
  };
  const subtractMonthsClamped = (date: Date, amount: number): Date => {
    const result = new Date(date.getFullYear(), date.getMonth(), 1);
    result.setMonth(result.getMonth() - amount);
    const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(date.getDate(), lastDay));
    return result;
  };
  switch (preset) {
    case 'THIS_MONTH':
      return { from: format(new Date(year, month, 1)), to: format(now) };
    case 'LAST_MONTH':
      return { from: format(new Date(year, month - 1, 1)), to: format(new Date(year, month, 0)) };
    case 'LAST_3_MONTHS':
      return { from: format(subtractMonthsClamped(now, 3)), to: format(now) };
    case 'LAST_6_MONTHS':
      return { from: format(subtractMonthsClamped(now, 6)), to: format(now) };
    case 'THIS_YEAR':
      return { from: format(new Date(year, 0, 1)), to: format(new Date(year, 11, 31)) };
    default:
      return { from: '', to: '' };
  }
}

/** Validates a YYYY-MM-DD calendar date without converting local midnight through UTC. */
export function isValidSuperadminAnalyticsReportsDateParam(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match;
  const calendarDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    calendarDate.getUTCFullYear() === Number(year) &&
    calendarDate.getUTCMonth() + 1 === Number(month) &&
    calendarDate.getUTCDate() === Number(day)
  );
}

/** Formats a custom date range label safely using calendar dates without UTC drift. */
export function formatSuperadminAnalyticsReportsRangeLabel(from: string, to: string, locale: string): string {
  const start = parseISO(from);
  const end = parseISO(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '';
  const dateLocale = locale.toLowerCase().startsWith('hi') ? hi : enUS;
  return `${formatDateFns(start, 'PP', { locale: dateLocale })} – ${formatDateFns(end, 'PP', { locale: dateLocale })}`;
}

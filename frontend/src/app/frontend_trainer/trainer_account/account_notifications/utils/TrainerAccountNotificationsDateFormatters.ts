import { format, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

import { displayValue } from '@/lib/display_value';

function resolveDateLocale(locale: string) {
  return locale.startsWith('hi') ? hi : enUS;
}

/** Formats notification counters cleanly using the active locale. */
export function formatTrainerNotificationNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** Formats ISO notification timestamps via date-fns while preserving preformatted relative labels and null-safe en-dash fallbacks. */
export function formatTrainerNotificationTime(
  value: string | Date | null | undefined,
  locale = 'en-IN',
): string {
  if (value === null || value === undefined || value === '') return displayValue(value);
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? displayValue(null)
      : format(value, 'dd MMM yyyy, hh:mm a', { locale: resolveDateLocale(locale) });
  }
  const isoCandidate = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}|$)/.test(value.trim());
  if (!isoCandidate) return displayValue(value);
  const parsed = parseISO(value);
  return Number.isNaN(parsed.getTime())
    ? displayValue(value)
    : format(parsed, 'dd MMM yyyy, hh:mm a', { locale: resolveDateLocale(locale) });
}

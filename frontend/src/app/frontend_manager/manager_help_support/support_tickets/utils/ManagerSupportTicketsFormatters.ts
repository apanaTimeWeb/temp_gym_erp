// RESPONSIBILITY: Module-local formatting helpers for Manager Support Tickets dates, times, and numbers.
import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

function resolveDateLocale(locale: string) {
  return locale.toLowerCase().startsWith('hi') ? hi : enUS;
}

function parseDateValue(value: string | Date): Date {
  return value instanceof Date ? value : parseISO(value);
}

/** Formats ticket counts using locale grouping rules. */
export function ManagerSupportTicketsFormatNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** Formats ISO timestamps into localized date and time for ticket rows. */
export function ManagerSupportTicketsFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseDateValue(value);
  if (!isValid(parsed)) return '—';
  try {
    return format(parsed, 'dd MMM, hh:mm a', { locale: resolveDateLocale(locale) });
  } catch {
    return '—';
  }
}

/** Formats message timestamps into localized short time inside conversation threads. */
export function ManagerSupportTicketsFormatTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseDateValue(value);
  if (!isValid(parsed)) return '—';
  try {
    return format(parsed, 'hh:mm a', { locale: resolveDateLocale(locale) });
  } catch {
    return '—';
  }
}

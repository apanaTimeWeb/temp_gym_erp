// RESPONSIBILITY: Module-local display formatters for attendance currency, dates, times, durations, and masked values.
import { format, parseISO } from 'date-fns';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'OMR', 'JOD', 'TND', 'IQD', 'LYD']);

/**
 * @description Formats a minor-unit monetary amount using Intl.NumberFormat with the active locale.
 * @edge-case Throws if amountMinor is non-finite; handles 0-, 2-, and 3-decimal ISO 4217 currencies.
 */
export function ManagerAttendanceTrackingFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) throw new Error('Invalid minor-unit monetary amount');
  const currency = currencyCode.trim().toUpperCase();
  const isZero = ZERO_DECIMAL_CURRENCIES.has(currency);
  const isThree = THREE_DECIMAL_CURRENCIES.has(currency);
  const divisor = isZero ? 1 : isThree ? 1000 : 100;
  const fractionDigits = isZero ? 0 : isThree ? 3 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/** @description Formats whole-number metrics with locale-aware grouping. */
export function ManagerAttendanceTrackingFormatNumber(value: number, locale?: string): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** @description Formats percentages to 1 decimal place using Intl.NumberFormat. */
export function ManagerAttendanceTrackingFormatPercent(value: number, locale?: string): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** @description Formats compact KPI values using Intl.NumberFormat. */
export function ManagerAttendanceTrackingFormatKpi(value: number, locale?: string): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** @description Neutral en-dash fallback preserving meaningful 0 and false values (Rule 78). */
export function ManagerAttendanceTrackingDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}

/** @description Masks PII values (phone, email, or generic identifier) for list/dropdown surfaces (Rule 43). */
export function ManagerAttendanceTrackingMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
  if (!value) return '—';
  if (type === 'phone') return value.length <= 4 ? '****' : `${value.slice(0, 2)}****${value.slice(-4)}`;
  if (type === 'email') {
    const [local, domain = ''] = value.split('@');
    return `${local?.slice(0, 2) ?? ''}***@${domain}`;
  }
  return value.length <= 4 ? '****' : `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

function parseDate(value: string | Date): Date {
  return value instanceof Date ? value : parseISO(value);
}

/** @description Formats a date value using the provided active locale. */
export function ManagerAttendanceTrackingFormatDate(value: string | Date | null | undefined, locale?: string): string {
  if (!value) return '—';
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

/** @description Formats a date-time value using the provided active locale. */
export function ManagerAttendanceTrackingFormatDateTime(value: string | Date | null | undefined, locale?: string): string {
  if (!value) return '—';
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

/** @description Formats an attendance calendar heading with the active locale (falls back to date-fns month/year). */
export function ManagerAttendanceTrackingFormatMonthYear(value: Date | string, locale?: string): string {
  const date = value instanceof Date ? value : parseISO(value);
  if (Number.isNaN(date.getTime())) return '—';
  if (locale) {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
  }
  return format(date, 'MMMM yyyy');
}

/** @description Formats attendance times (ISO timestamps, HH:mm, or HH:mm:ss) safely without throwing on invalid input. */
export function ManagerAttendanceTrackingFormatTime(value?: string, locale?: string): string {
  if (!value) return '—';
  const trimmed = value.trim();
  if (!trimmed) return '—';
  let date = new Date(trimmed);
  if (!Number.isFinite(date.getTime())) {
    const timeMatch = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
    if (timeMatch) {
      const hours = timeMatch[1]!.padStart(2, '0');
      const minutes = timeMatch[2]!;
      const seconds = timeMatch[3] ?? '00';
      date = new Date(1970, 0, 1, Number(hours), Number(minutes), Number(seconds));
    }
  }
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date)
    : trimmed;
}

/** @description Formats duration in minutes to concise human-readable hours/minutes. */
export function ManagerAttendanceTrackingFormatDuration(minutes?: number): string {
  if (!minutes || !Number.isFinite(minutes) || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

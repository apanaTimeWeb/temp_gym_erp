import { format, parseISO } from 'date-fns';
import { enIN, hi } from 'date-fns/locale';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD']);

function resolveDateLocale(locale: string) {
  return locale.startsWith('hi') ? hi : enIN;
}

/**
 * Module-local display utilities for maintenance. Converts minor-unit monetary values,
 * dates, nullable display values, masked identifiers, numeric metrics, and percentages.
 */
export function ManagerMaintenanceRequestsFormatCurrency(amountMinor: number, currency: string, locale: string): string {
  const divisor = ZERO_DECIMAL_CURRENCIES.has(currency) ? 1 : THREE_DECIMAL_CURRENCIES.has(currency) ? 1000 : 100;
  const fractionDigits = divisor === 1 ? 0 : THREE_DECIMAL_CURRENCIES.has(currency) ? 3 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/** Formats integer metrics using locale-aware grouping. */
export function ManagerMaintenanceRequestsFormatNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** Formats percentages with fixed 1-decimal precision. */
export function ManagerMaintenanceRequestsFormatPercent(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** Formats compact KPI values. */
export function ManagerMaintenanceRequestsFormatKpi(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** Returns en-dash fallback for nullish/empty values while preserving 0 and false. */
export function ManagerMaintenanceRequestsDisplayValue(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === '' ? '—' : String(value);
}

/** Masks sensitive phone/email/identifier values for safe list display. */
export function ManagerMaintenanceRequestsMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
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

/** Formats ISO date strings with date-fns and active locale. */
export function ManagerMaintenanceRequestsFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseDate(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return format(parsed, 'dd MMM yyyy', { locale: resolveDateLocale(locale) });
}

/** Formats ISO date-time strings with date-fns and active locale. */
export function ManagerMaintenanceRequestsFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseDate(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return format(parsed, 'dd MMM yyyy, hh:mm a', { locale: resolveDateLocale(locale) });
}

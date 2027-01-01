// RESPONSIBILITY: Provides module-local currency, number, percent, date, masking, and nullable display formatters for maintenance requests.
import { format, parseISO } from 'date-fns';
import { enIN, hi } from 'date-fns/locale';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD']);

function resolveDateLocale(locale: string) {
  return locale.startsWith('hi') ? hi : enIN;
}

function resolveMinorUnitMeta(currency: string): { divisor: number; fractionDigits: number } {
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) {
    return { divisor: 1, fractionDigits: 0 };
  }
  if (THREE_DECIMAL_CURRENCIES.has(currency)) {
    return { divisor: 1000, fractionDigits: 3 };
  }
  return { divisor: 100, fractionDigits: 2 };
}

/**
 * Module-local display utilities for maintenance. Converts minor-unit monetary values,
 * dates, nullable display values, masked identifiers, numeric metrics, and percentages.
 */
export function ManagerMaintenanceRequestsFormatCurrency(amountMinor: number, currency: string, locale: string): string {
  const { divisor, fractionDigits } = resolveMinorUnitMeta(currency);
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

/** Returns en-dash fallback for nullish/empty/NaN values while preserving 0 and boolean values. */
export function ManagerMaintenanceRequestsDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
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

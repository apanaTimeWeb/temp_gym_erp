// RESPONSIBILITY: Provides module-local currency, number, percent, date, masking, and nullable display formatters for membership_lifecycle.
import { parseISO } from 'date-fns';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD']);

function resolveMinorUnitMeta(currencyCode: string): { divisor: number; fractionDigits: number } {
  if (ZERO_DECIMAL_CURRENCIES.has(currencyCode)) return { divisor: 1, fractionDigits: 0 };
  if (THREE_DECIMAL_CURRENCIES.has(currencyCode)) return { divisor: 1000, fractionDigits: 3 };
  return { divisor: 100, fractionDigits: 2 };
}

/** Converts minor-unit monetary values into locale-formatted currency strings. */
export function ManagerMembershipLifecycleFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  const { divisor, fractionDigits } = resolveMinorUnitMeta(currencyCode);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/** Formats integer metrics using locale-aware grouping. */
export function ManagerMembershipLifecycleFormatNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** Formats percentages with fixed 1-decimal precision. */
export function ManagerMembershipLifecycleFormatPercent(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** Formats compact KPI values. */
export function ManagerMembershipLifecycleFormatKpi(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** Renders a safe nullable display value while preserving 0 and boolean values. */
export function ManagerMembershipLifecycleDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}

/** Masks sensitive phone, email, or identifier values for safe list display. */
export function ManagerMembershipLifecycleMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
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

/** Formats ISO date strings with Intl.DateTimeFormat and active locale. */
export function ManagerMembershipLifecycleFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

/** Formats ISO date-time strings with Intl.DateTimeFormat and active locale. */
export function ManagerMembershipLifecycleFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

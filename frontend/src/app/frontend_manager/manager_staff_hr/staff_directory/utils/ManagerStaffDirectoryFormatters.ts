// RESPONSIBILITY: Module-local display utilities for staff_directory covering minor-unit currency, dates, nullable values, and masking.
import { format, isValid, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD', 'OMR', 'TND']);

function resolveDateLocale(locale: string) {
  return locale.toLowerCase().startsWith('hi') ? hi : enUS;
}

function resolveFractionDigits(currencyCode: string): number {
  const normalized = currencyCode.trim().toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(normalized)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(normalized)) return 3;
  return 2;
}

/**
 * @description Formats minor-unit monetary integers through Intl.NumberFormat with explicit 0/2/3-decimal handling.
 */
export function ManagerStaffPayrollAndAttendanceFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) return '—';
  const currency = currencyCode.trim().toUpperCase();
  const fractionDigits = resolveFractionDigits(currency);
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / 10 ** fractionDigits);
}

/**
 * @description Formats an integer metric without decimals, returning en-dash on non-finite inputs.
 */
export function ManagerStaffPayrollAndAttendanceFormatNumber(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/**
 * @description Formats percentage values (0–100 scale), returning en-dash on non-finite inputs.
 */
export function ManagerStaffPayrollAndAttendanceFormatPercent(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/**
 * @description Formats compact KPI metrics, returning en-dash on non-finite inputs.
 */
export function ManagerStaffPayrollAndAttendanceFormatKpi(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/**
 * @description Delegates nullable display formatting to global displayValue() so 0/False/True stay preserved.
 */
export function ManagerStaffPayrollAndAttendanceDisplayValue(value: unknown): string {
  return displayValue(value);
}

/**
 * @description Masks sensitive identifiers for list/display safety without mutating source data.
 */
export function ManagerStaffPayrollAndAttendanceMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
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

function safeFormat(value: string | Date, pattern: string, locale: string): string {
  const date = parseDate(value);
  if (!isValid(date)) return '—';
  try { return format(date, pattern, { locale: resolveDateLocale(locale) }); } catch { return '—'; }
}

/**
 * @description Formats an ISO date string or Date object safely into a localized short date.
 */
export function ManagerStaffPayrollAndAttendanceFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  return safeFormat(value, 'dd MMM yyyy', locale);
}

/**
 * @description Formats an ISO timestamp or Date object safely into a localized short date-time.
 */
export function ManagerStaffPayrollAndAttendanceFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  return safeFormat(value, 'dd MMM yyyy, hh:mm a', locale);
}

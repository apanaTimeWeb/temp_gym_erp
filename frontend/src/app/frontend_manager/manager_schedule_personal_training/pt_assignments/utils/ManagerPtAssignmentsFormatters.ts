// RESPONSIBILITY: Module-local display utilities for pt_assignments covering minor-unit currency, dates, nullable values, and masking.
import { parseISO } from 'date-fns';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP', 'ISK']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD', 'OMR', 'TND']);

function resolveFractionDigits(currencyCode: string): number {
  const normalized = currencyCode.trim().toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(normalized)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(normalized)) return 3;
  return 2;
}

/**
 * @description Formats minor-unit monetary integers through Intl.NumberFormat with explicit 0/2/3-decimal handling.
 * @dependencies Uses standard Intl.NumberFormat API only.
 * @edge-case Returns '—' for non-finite numbers and normalizes currency code casing.
 */
export function ManagerPtAssignmentsFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) return '—';
  const currency = currencyCode.trim().toUpperCase();
  const fractionDigits = resolveFractionDigits(currency);
  const divisor = 10 ** fractionDigits;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/**
 * @description Formats an integer metric without decimal places.
 */
export function ManagerPtAssignmentsFormatNumber(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/**
 * @description Formats percentage values (0–100 scale) using Intl.NumberFormat.
 */
export function ManagerPtAssignmentsFormatPercent(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/**
 * @description Formats compact KPI metrics using Intl.NumberFormat.
 */
export function ManagerPtAssignmentsFormatKpi(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/**
 * @description Delegates nullable display formatting to global displayValue() so 0 and false remain preserved and empty values render en-dash.
 */
export function ManagerPtAssignmentsDisplayValue(value: unknown): string {
  return displayValue(value);
}

/**
 * @description Masks sensitive identifiers for list/display safety without mutating source data.
 */
export function ManagerPtAssignmentsMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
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

/**
 * @description Formats an ISO date string or Date object into a localized short date.
 */
export function ManagerPtAssignmentsFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

/**
 * @description Formats an ISO timestamp or Date object into a localized short date-time.
 */
export function ManagerPtAssignmentsFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = parseDate(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}

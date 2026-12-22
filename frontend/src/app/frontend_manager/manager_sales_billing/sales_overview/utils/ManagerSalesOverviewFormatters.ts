import { parseISO } from 'date-fns';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW', 'VND', 'CLP']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD', 'OMR', 'TND']);

/**
 * @description Formats minor-unit monetary values using ISO currency decimals and the active locale.
 */
export function ManagerSalesOverviewFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  const currency = currencyCode.toUpperCase();
  let divisor = 100;
  let decimals = 2;
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) {
    divisor = 1;
    decimals = 0;
  } else if (THREE_DECIMAL_CURRENCIES.has(currency)) {
    divisor = 1000;
    decimals = 3;
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amountMinor / divisor);
}

/**
 * @description Formats or transforms data for manager sales presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerSalesOverviewFormatNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/**
 * @description Formats or transforms data for manager sales presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerSalesOverviewFormatPercent(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/**
 * @description Formats or transforms data for manager sales presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerSalesOverviewFormatKpi(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** @description Delegates nullable display normalization to `@/lib/display_value`, preserving `0` and booleans. */
export function ManagerSalesOverviewDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}

/**
 * @description Formats or transforms data for manager sales presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerSalesOverviewMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
  if (!value) return '—';
  if (type === 'phone') return value.length <= 4 ? '****' : `${value.slice(0, 2)}****${value.slice(-4)}`;
  if (type === 'email') {
    const [local, domain = ''] = value.split('@');
    return `${local?.slice(0, 2) ?? ''}***@${domain}`;
  }
  return value.length <= 4 ? '****' : `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

function parseDate(value: string | Date): Date | null {
  const parsed = value instanceof Date ? value : parseISO(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

function formatLocalizedDate(value: string | Date | null | undefined, locale: string, includeTime = false): string {
  if (value === null || value === undefined || value === '') return '—';
  const date = parseDate(value);
  if (!date) return '—';
  const options: Intl.DateTimeFormatOptions = includeTime
    ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: 'short', year: 'numeric' };
  try {
    return new Intl.DateTimeFormat(locale, options).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-IN', options).format(date);
  }
}

/** @description Formats a relative day count using the active locale. */
export function ManagerSalesOverviewFormatRelativeDays(days: number, locale = 'en-IN'): string {
  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(days, 'day');
  } catch {
    return new Intl.RelativeTimeFormat('en-IN', { numeric: 'auto' }).format(days, 'day');
  }
}

/** @description Formats a date using the active locale and returns an en-dash for absent or invalid values. */
export function ManagerSalesOverviewFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  return formatLocalizedDate(value, locale);
}

/** @description Formats a date and time using the active locale and returns an en-dash for absent or invalid values. */
export function ManagerSalesOverviewFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  return formatLocalizedDate(value, locale, true);
}




import { displayValue } from '@/lib/display_value';

/**
 * Module-local display utilities for notifications. Converts minor-unit monetary values,
 * dates, nullable display values, masked identifiers, numeric metrics, and percentages.
 */
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD']);

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  const isZeroDecimal = ZERO_DECIMAL_CURRENCIES.has(currencyCode);
  const isThreeDecimal = THREE_DECIMAL_CURRENCIES.has(currencyCode);
  let divisor = 100;
  let fractionDigits = 2;
  if (isZeroDecimal) {
    divisor = 1;
    fractionDigits = 0;
  } else if (isThreeDecimal) {
    divisor = 1000;
    fractionDigits = 3;
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxFormatNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxFormatPercent(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxFormatKpi(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
  if (!value) return '—';
  if (type === 'phone') return value.length <= 4 ? '****' : `${value.slice(0, 2)}****${value.slice(-4)}`;
  if (type === 'email') {
    const [local, domain = ''] = value.split('@');
    return `${local?.slice(0, 2) ?? ''}***@${domain}`;
  }
  return value.length <= 4 ? '****' : `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

function parseDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function formatLocalizedDate(value: string | Date | null | undefined, locale: string, options: Intl.DateTimeFormatOptions): string {
  if (!value) return '—';
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return '—';
  try { return new Intl.DateTimeFormat(locale, options).format(date); } catch { return new Intl.DateTimeFormat('en-IN', options).format(date); }
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  return formatLocalizedDate(value, locale, { day: '2-digit', month: 'short', year: 'numeric' });
}

/**
 * @description Formats or transforms data for manager notifications presentation without owning server state.
 * @dependencies Uses module-local formatting/constants and approved platform APIs only.
 * @edge-case Returns the documented fallback or masked representation for nullish, invalid, or sensitive values.
 */
export function ManagerNotificationsInboxFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  return formatLocalizedDate(value, locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
}

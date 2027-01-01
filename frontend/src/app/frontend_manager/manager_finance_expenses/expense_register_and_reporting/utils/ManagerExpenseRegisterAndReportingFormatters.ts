import { displayValue } from '@/lib/display_value';

/**
 * Module-local display utilities for expenses. Converts minor-unit monetary values,
 * dates, nullable display values, masked identifiers, numeric metrics, percentages, and CSV serialization.
 */
const ZERO_DECIMAL_CURRENCIES = new Set(['JPY', 'KRW']);
const THREE_DECIMAL_CURRENCIES = new Set(['KWD', 'BHD', 'JOD', 'IQD']);

/** @description Formats minor-unit monetary values into localized currency text. */
export function ManagerExpenseRegisterAndReportingFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  const isZero = ZERO_DECIMAL_CURRENCIES.has(currencyCode);
  const isThree = THREE_DECIMAL_CURRENCIES.has(currencyCode);
  const divisor = isZero ? 1 : isThree ? 1000 : 100;
  const fractionDigits = isZero ? 0 : isThree ? 3 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/** @description Formats counts without decimal places. */
export function ManagerExpenseRegisterAndReportingFormatNumber(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** @description Formats percentage values with one decimal place. */
export function ManagerExpenseRegisterAndReportingFormatPercent(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** @description Formats compact KPI numeric labels. */
export function ManagerExpenseRegisterAndReportingFormatKpi(value: number, locale = 'en-IN'): string {
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** @description Displays nullable or empty values using a canonical en-dash while preserving zero and false. */
export function ManagerExpenseRegisterAndReportingDisplayValue(value: string | number | boolean | null | undefined): string {
  return displayValue(value);
}

/** @description Masks phone numbers, emails, and identifiers before presentation. */
export function ManagerExpenseRegisterAndReportingMaskSensitiveData(
  value: string | null | undefined,
  type: 'phone' | 'email' | 'identifier' = 'identifier',
): string {
  if (!value) return '—';
  if (type === 'phone') return value.length <= 4 ? '****' : `${value.slice(0, 2)}****${value.slice(-4)}`;
  if (type === 'email') {
    const [local, domain = ''] = value.split('@');
    return `${local?.slice(0, 2) ?? ''}***@${domain}`;
  }
  return value.length <= 4 ? '****' : `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

function parseDate(value: string | Date): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const parsed = dateOnly ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) : new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** @description Formats date values using localized short month presentation. */
export function ManagerExpenseRegisterAndReportingFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = parseDate(value);
  return date ? new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' }).format(date) : '—';
}

/** @description Formats date-time timestamps in the active locale. */
export function ManagerExpenseRegisterAndReportingFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const date = parseDate(value);
  return date
    ? new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date)
    : '—';
}

/** @description Serializes expense rows into injection-safe RFC-4180 CSV text with human major-unit decimals. */
export function ManagerExpenseRegisterAndReportingBuildCsv(
  rows: ReadonlyArray<{ id: string; title: string; category: string; amount: number; date: string; status: string; currency?: string }>,
): string {
  const escapeCell = (value: unknown) => {
    const raw = String(value ?? '');
    const safe = /^[\s]*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const toMajorDecimal = (amountMinor: number, currencyCode = 'INR') => {
    const code = currencyCode.toUpperCase();
    const isZero = ZERO_DECIMAL_CURRENCIES.has(code);
    const isThree = THREE_DECIMAL_CURRENCIES.has(code);
    const divisor = isZero ? 1 : isThree ? 1000 : 100;
    const fractionDigits = isZero ? 0 : isThree ? 3 : 2;
    return (Number(amountMinor ?? 0) / divisor).toFixed(fractionDigits);
  };
  const currencies = new Set(rows.map((item) => (item.currency || 'INR').toUpperCase()));
  const amountHeader = currencies.size === 1 ? `Amount (${[...currencies][0]})` : 'Amount (Major Units)';
  const header = ['ID', 'Title', 'Category', amountHeader, 'Currency', 'Date', 'Status'];
  return [
    header,
    ...rows.map((item) => {
      const currency = (item.currency || 'INR').toUpperCase();
      return [item.id, item.title, item.category, toMajorDecimal(item.amount, currency), currency, item.date, item.status];
    }),
  ]
    .map((row) => row.map(escapeCell).join(','))
    .join('\n');
}

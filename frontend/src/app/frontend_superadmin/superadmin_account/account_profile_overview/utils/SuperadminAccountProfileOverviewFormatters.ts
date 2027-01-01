'use client';

// RESPONSIBILITY: Feature-local display formatting required by architecture Rule 80 and Rule 24.
import { format as formatDateValue, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

const getLocale = (explicitLocale?: string): string => {
  if (explicitLocale && explicitLocale.trim()) return explicitLocale;
  if (typeof document !== 'undefined' && document.documentElement.lang) return document.documentElement.lang;
  return 'en-IN';
};

const getDateFnsLocale = (explicitLocale?: string) => (getLocale(explicitLocale).toLowerCase().startsWith('hi') ? hi : enUS);

const toValidDate = (value: string | number | Date | null | undefined): Date | null => {
  if (value == null || value === '') return null;
  const date = value instanceof Date ? value : typeof value === 'number' ? new Date(value) : parseISO(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

/**
 * @description Formats integer or numeric counts using locale-aware grouping and en-dash fallback.
 * @dependencies Pure feature-local formatter using Intl.NumberFormat.
 * @edge-case Returns '—' for nullish or NaN inputs while preserving 0.
 */
export function formatNumber(value: number | null | undefined, locale?: string): string {
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat(getLocale(locale), { maximumFractionDigits: 0 }).format(value);
}

/**
 * @description Formats percentages to exactly 1 decimal place with en-dash fallback.
 * @dependencies Pure feature-local formatter using Intl.NumberFormat.
 * @edge-case Returns '—' for nullish or NaN inputs while preserving 0.0%.
 */
export function formatPercent1dp(value: number | null | undefined, locale?: string): string {
  if (value == null || Number.isNaN(value)) return '—';
  return `${new Intl.NumberFormat(getLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)}%`;
}

/**
 * @description Formats UTC timestamps or Date values into localized date+time strings via date-fns.
 * @dependencies date-fns and active locale.
 * @edge-case Returns '—' for nullish, empty, or invalid date inputs.
 */
export function formatDateTime(value: string | number | Date | null | undefined, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '—';
  return formatDateValue(date, 'dd MMM yyyy, HH:mm', { locale: getDateFnsLocale(locale) });
}

/**
 * @description Formats UTC timestamps or Date values into localized date strings via date-fns.
 * @dependencies date-fns and active locale.
 * @edge-case Returns '—' for nullish, empty, or invalid date inputs.
 */
export function formatDate(value: string | number | Date | null | undefined, locale?: string): string {
  const date = toValidDate(value);
  if (!date) return '—';
  return formatDateValue(date, 'dd MMM yyyy', { locale: getDateFnsLocale(locale) });
}

/**
 * @description Formats elapsed seconds into compact human-readable duration strings.
 * @dependencies Pure feature-local utility.
 * @edge-case Clamps negative seconds to 0s and returns '—' for nullish/NaN inputs.
 */
export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || Number.isNaN(seconds)) return '—';
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s}s`;
  return `${s}s`;
}

/**
 * @description Formats large KPI numbers using compact locale notation.
 * @dependencies Intl.NumberFormat.
 * @edge-case Returns '—' for nullish or NaN inputs.
 */
export function formatKPI(value: number | null | undefined, locale?: string): string {
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat(getLocale(locale), { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/**
 * @description Formats decimal values with bounded fraction digits.
 * @dependencies Intl.NumberFormat.
 * @edge-case Returns '—' for nullish or NaN inputs.
 */
export function formatDecimal(value: number | null | undefined, maximumFractionDigits = 2, locale?: string): string {
  if (value == null || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat(getLocale(locale), { maximumFractionDigits }).format(value);
}

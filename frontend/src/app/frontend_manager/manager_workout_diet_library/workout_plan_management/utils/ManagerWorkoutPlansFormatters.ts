import { format, parseISO } from 'date-fns';
import { enUS, hi } from 'date-fns/locale';

import { displayValue } from '@/lib/display_value';

const ZERO_DECIMAL_CURRENCIES = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW',
  'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF',
]);
const THREE_DECIMAL_CURRENCIES = new Set(['BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND']);

const MANAGER_WORKOUT_PLANS_LEVEL_DISPLAY_LABEL_KEYS: Record<string, string> = {
  BEGINNER: 'COPY_BEGINNER',
  INTERMEDIATE: 'COPY_INTERMEDIATE',
  ADVANCED: 'COPY_ADVANCED',
};

function resolveDateLocale(locale: string) {
  return locale.startsWith('hi') ? hi : enUS;
}

function parseSafeDate(value: string | Date): Date | null {
  const parsed = value instanceof Date ? value : parseISO(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Formats minor-unit monetary values using currency-appropriate precision (0/2/3-decimal aware). */
export function ManagerWorkoutPlansFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
  if (!Number.isFinite(amountMinor)) return '—';
  const normalizedCurrency = currencyCode.toUpperCase();
  const divisor = ZERO_DECIMAL_CURRENCIES.has(normalizedCurrency)
    ? 1
    : THREE_DECIMAL_CURRENCIES.has(normalizedCurrency)
      ? 1000
      : 100;
  const fractionDigits = divisor === 1 ? 0 : divisor === 1000 ? 3 : 2;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: normalizedCurrency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amountMinor / divisor);
}

/** Formats an integer/metric count with locale grouping and no decimals. */
export function ManagerWorkoutPlansFormatNumber(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** Formats a 0–100 percentage metric with one decimal place. */
export function ManagerWorkoutPlansFormatPercent(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** Formats compact KPI counters for summary cards. */
export function ManagerWorkoutPlansFormatKpi(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** Maps a workout level code to its localized translation key with safe fallback. */
export function ManagerWorkoutPlansGetLevelLabelKey(value: string): string {
  return MANAGER_WORKOUT_PLANS_LEVEL_DISPLAY_LABEL_KEYS[value] ?? 'COPY_N';
}

/** Maps a workout difficulty code to its localized translation key with safe fallback. */
export function ManagerWorkoutPlansGetDifficultyLabelKey(value: string): string {
  return MANAGER_WORKOUT_PLANS_LEVEL_DISPLAY_LABEL_KEYS[value] ?? 'COPY_N';
}

/** Delegates nullish/empty fallback formatting to host displayValue primitive. */
export function ManagerWorkoutPlansDisplayValue(value: unknown): string {
  return displayValue(value);
}

/** Masks sensitive identifiers (phone, email, or generic string) for UI display. */
export function ManagerWorkoutPlansMaskSensitiveData(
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

/** Formats an ISO date string or Date object safely, returning '—' on invalid values. */
export function ManagerWorkoutPlansFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseSafeDate(value);
  return parsed ? format(parsed, 'dd MMM yyyy', { locale: resolveDateLocale(locale) }) : '—';
}

/** Formats an ISO date-time string or Date object safely, returning '—' on invalid values. */
export function ManagerWorkoutPlansFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseSafeDate(value);
  return parsed ? format(parsed, 'dd MMM yyyy, hh:mm a', { locale: resolveDateLocale(locale) }) : '—';
}

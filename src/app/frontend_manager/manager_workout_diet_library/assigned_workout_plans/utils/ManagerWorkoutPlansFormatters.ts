// RESPONSIBILITY: Module-local display utilities for assigned_workout_plans.
import { format, parseISO } from 'date-fns';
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

const MANAGER_WORKOUT_PLANS_LEVEL_DISPLAY_LABEL_KEYS: Record<string, string> = {
  BEGINNER: 'COPY_BEGINNER',
  INTERMEDIATE: 'COPY_INTERMEDIATE',
  ADVANCED: 'COPY_ADVANCED',
};

/** Converts minor-unit monetary values into locale-formatted currency strings. */
export function ManagerWorkoutPlansFormatCurrency(amountMinor: number, currencyCode: string, locale: string): string {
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

/** Formats an integer metric using locale grouping. */
export function ManagerWorkoutPlansFormatNumber(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

/** Formats a 0–100 numeric percentage with one decimal place. */
export function ManagerWorkoutPlansFormatPercent(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value / 100);
}

/** Formats compact KPI values for summary cards. */
export function ManagerWorkoutPlansFormatKpi(value: number, locale = 'en-IN'): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

export function ManagerWorkoutPlansGetLevelLabelKey(value: string): string {
  return MANAGER_WORKOUT_PLANS_LEVEL_DISPLAY_LABEL_KEYS[value] ?? 'COPY_N';
}

export function ManagerWorkoutPlansGetDifficultyLabelKey(value: string): string {
  return MANAGER_WORKOUT_PLANS_LEVEL_DISPLAY_LABEL_KEYS[value] ?? 'COPY_N';
}

/** Delegates nullable display formatting to global displayValue() preserving 0/False/True. */
export function ManagerWorkoutPlansDisplayValue(value: unknown): string {
  return displayValue(value);
}

/** Masks sensitive phone numbers, emails, and identifiers for safe table rendering. */
export function ManagerWorkoutPlansMaskSensitiveData(value: string | null | undefined, type: 'phone' | 'email' | 'identifier' = 'identifier'): string {
  if (!value) return '—';
  if (type === 'phone') return value.length <= 4 ? '****' : `${value.slice(0, 2)}****${value.slice(-4)}`;
  if (type === 'email') {
    const [local, domain = ''] = value.split('@');
    return `${local?.slice(0, 2) ?? ''}***@${domain}`;
  }
  return value.length <= 4 ? '****' : `${'*'.repeat(Math.max(0, value.length - 4))}${value.slice(-4)}`;
}

function parseSafeDate(value: string | Date): Date | null {
  const parsed = value instanceof Date ? value : parseISO(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Formats an ISO date string or Date using date-fns with the active UI locale. */
export function ManagerWorkoutPlansFormatDate(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseSafeDate(value);
  return parsed ? format(parsed, 'dd MMM yyyy', { locale: resolveDateLocale(locale) }) : '—';
}

/** Formats an ISO timestamp or Date with time using date-fns and the active UI locale. */
export function ManagerWorkoutPlansFormatDateTime(value: string | Date | null | undefined, locale = 'en-IN'): string {
  if (!value) return '—';
  const parsed = parseSafeDate(value);
  return parsed ? format(parsed, 'dd MMM yyyy, hh:mm a', { locale: resolveDateLocale(locale) }) : '—';
}

// RESPONSIBILITY: Pure domain helpers for assigned-workout-plans normalization and civil date formatting (Zero ORM imports).
import { ASSIGNED_WORKOUT_PLANS_FALLBACKS } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-constants/manager-assigned-workout-plans.constants';

/** Trims string inputs safely without altering non-strings. */
export const trimStr = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

/** Parses optional boolean query parameters strictly without truthy-string pitfalls. */
export const toOptionalBooleanQuery = ({ value }: { value: unknown }): unknown => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  const lower = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return lower === 'true' || lower === '1' ? true : lower === 'false' || lower === '0' ? false : value;
};

/** Returns non-empty trimmed label or deterministic UNSPECIFIED sentinel (never invents fake names). */
export function resolveDisplayLabel(value: string | null | undefined): string {
  const cleaned = typeof value === 'string' ? value.trim() : '';
  return cleaned.length > 0 ? cleaned : ASSIGNED_WORKOUT_PLANS_FALLBACKS.UNSPECIFIED;
}

/** Formats PG `date` values strictly as YYYY-MM-DD civil dates to avoid UTC/TZ off-by-one shifts (Rule 71). */
export function formatCivilDateOnly(value: string | Date): string {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
    return match?.[1] ?? trimmed;
  }
  if (Number.isNaN(value.getTime())) return '';
  return value.toISOString().slice(0, 10);
}

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
export function escapeAssignmentLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

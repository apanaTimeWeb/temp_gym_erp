// RESPONSIBILITY: Pure domain helpers for diet meal validation, normalization & PG error detection (Zero ORM imports).
import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { DIET_PLAN_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';

import type {
  DietMealObjectWire,
  DietMealWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-types/manager-library-diet-plans.types';

function isValidOptionalString(value: unknown, maxLen: number): boolean {
  return value === undefined || (typeof value === 'string' && value.trim().length <= maxLen);
}

function isValidMealObject(raw: unknown): raw is DietMealObjectWire {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const m = raw as Record<string, unknown>;
  const allowedKeys = new Set(['time', 'name', 'calories', 'items', 'description', 'foods']);
  if (Object.keys(m).some((k) => !allowedKeys.has(k))) return false;
  const validCal =
    m.calories === undefined ||
    (typeof m.calories === 'number' && Number.isInteger(m.calories) && m.calories >= 0 && m.calories <= DIET_PLAN_LIMITS.MEAL_CALORIES_MAX);
  const validFoods =
    m.foods === undefined ||
    (Array.isArray(m.foods) &&
      m.foods.length <= DIET_PLAN_LIMITS.MEAL_FOODS_MAX &&
      m.foods.every((f) => typeof f === 'string' && f.trim().length >= 1 && f.trim().length <= DIET_PLAN_LIMITS.MEAL_FOOD_LEN_MAX));
  return (
    isValidOptionalString(m.time, DIET_PLAN_LIMITS.MEAL_TIME_MAX) &&
    isValidOptionalString(m.name, DIET_PLAN_LIMITS.MEAL_NAME_MAX) &&
    isValidOptionalString(m.items, DIET_PLAN_LIMITS.MEAL_STR_MAX) &&
    isValidOptionalString(m.description, DIET_PLAN_LIMITS.MEAL_STR_MAX) &&
    validCal &&
    validFoods
  );
}

/** Validates DietMeal[] payload (each entry is a non-empty string or allowlisted DietMeal object). */
export function isValidMealsValue(value: unknown): value is DietMealWire[] {
  if (!Array.isArray(value) || value.length > DIET_PLAN_LIMITS.MAX_MEALS) return false;
  return value.every((entry) => {
    if (typeof entry === 'string') {
      const len = entry.trim().length;
      return len >= 1 && len <= DIET_PLAN_LIMITS.MEAL_STR_MAX;
    }
    return isValidMealObject(entry);
  });
}

function normalizeMealObject(m: DietMealObjectWire): DietMealObjectWire {
  const cleanOpt = (v: unknown) => {
    if (typeof v !== 'string') return undefined;
    const cleaned = sanitizePlainText(v);
    return cleaned.length > 0 ? cleaned : undefined;
  };
  const time = cleanOpt(m.time);
  const name = cleanOpt(m.name);
  const items = cleanOpt(m.items);
  const description = cleanOpt(m.description);
  const foods = Array.isArray(m.foods) ? m.foods.map((f) => sanitizePlainText(f)).filter(Boolean) : undefined;
  return {
    ...(time !== undefined ? { time } : {}),
    ...(name !== undefined ? { name } : {}),
    ...(m.calories !== undefined ? { calories: m.calories } : {}),
    ...(items !== undefined ? { items } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(foods !== undefined && foods.length > 0 ? { foods } : {}),
  };
}

/** Sanitizes and trims meal entries without discarding valid numeric 0 calories. */
export function normalizeMeals(raw: readonly DietMealWire[] | undefined): DietMealWire[] {
  if (!Array.isArray(raw)) return [];
  const out: DietMealWire[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string') {
      const cleaned = sanitizePlainText(entry);
      if (cleaned.length > 0) out.push(cleaned);
    } else if (entry && typeof entry === 'object') {
      out.push(normalizeMealObject(entry));
    }
  }
  return out;
}

/** Normalizes empty/whitespace optional string to null so DB clears cleanly. */
export function toNullableTrimmedString(value: string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const cleaned = value.trim();
  return cleaned.length > 0 ? cleaned : null;
}

/** Extracts PostgreSQL SQLSTATE error code safely without `any`. */
export function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const errObj = error as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof errObj.code === 'string') return errObj.code;
  if (typeof errObj.driverError?.code === 'string') return errObj.driverError.code;
  return undefined;
}

/** DTO transform helpers keeping strict null/0/empty semantics without `Number(null) === 0` coercion. */
export const trimStr = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);
export const normalizeGoalFilter = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' && (value.trim() === '' || value.trim().toUpperCase() === 'ALL') ? undefined : trimStr({ value });
export const toOptionalInt = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? (value.trim() === '' ? undefined : Number(value.trim())) : value;
export const toOptionalBooleanQuery = ({ value }: { value: unknown }): unknown => {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'boolean') return value;
  const lower = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return lower === 'true' || lower === '1' ? true : lower === 'false' || lower === '0' ? false : value;
};

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
export function escapeDietLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

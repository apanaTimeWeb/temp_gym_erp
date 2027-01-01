// RESPONSIBILITY: Pure domain helpers for workout-plan normalization, schedule validation & PG error detection (Zero ORM imports).
import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { WORKOUT_PLAN_LIMITS } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';

import type {
  WorkoutDayWire,
  WorkoutExerciseWire,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-types/manager-workout-plan-management.types';

/** Normalizes tags into unique trimmed non-empty strings. */
export function normalizeTags(raw: readonly string[] | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const entry of raw) {
    const cleaned = entry.trim();
    const key = cleaned.toLowerCase();
    if (cleaned.length > 0 && !seen.has(key)) {
      seen.add(key);
      out.push(cleaned);
    }
  }
  return out;
}

function isValidExerciseEntry(raw: unknown): raw is WorkoutExerciseWire {
  if (!raw || typeof raw !== 'object') return false;
  const e = raw as Record<string, unknown>;
  const validName = typeof e.name === 'string' && sanitizePlainText(e.name).length >= 1 && sanitizePlainText(e.name).length <= 120;
  const validSets = typeof e.sets === 'number' && Number.isInteger(e.sets) && e.sets >= 1 && e.sets <= 50;
  const validNumReps = typeof e.reps === 'number' && Number.isInteger(e.reps) && e.reps >= 1 && e.reps <= 1000;
  const validStrReps = typeof e.reps === 'string' && sanitizePlainText(e.reps).length >= 1 && sanitizePlainText(e.reps).length <= 40;
  return validName && validSets && (validNumReps || validStrReps);
}

/** Validates scalar day count (1..365) OR structured WorkoutDay[] array. */
export function isValidWorkoutDaysValue(value: unknown): value is number | WorkoutDayWire[] {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= WORKOUT_PLAN_LIMITS.DAYS_MIN && value <= WORKOUT_PLAN_LIMITS.DAYS_MAX;
  }
  if (!Array.isArray(value) || value.length < WORKOUT_PLAN_LIMITS.DAYS_MIN || value.length > WORKOUT_PLAN_LIMITS.DAYS_MAX) {
    return false;
  }
  return value.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const d = item as Record<string, unknown>;
    const validDay = typeof d.day === 'number' && Number.isInteger(d.day) && d.day >= 1 && d.day <= WORKOUT_PLAN_LIMITS.DAYS_MAX;
    const validFocus = typeof d.focus === 'string' && sanitizePlainText(d.focus).length >= 1 && sanitizePlainText(d.focus).length <= 120;
    const validRest = typeof d.isRest === 'boolean';
    const validEx = d.exercises === undefined || (
      Array.isArray(d.exercises) &&
      d.exercises.length <= WORKOUT_PLAN_LIMITS.MAX_EXERCISES_PER_DAY &&
      d.exercises.every(isValidExerciseEntry)
    );
    return validDay && validFocus && validRest && validEx;
  });
}

/** Splits days input into persisted daysCount integer + optional planJson.days snapshot. */
export function resolveDaysStorage(days: number | WorkoutDayWire[]): { daysCount: number; planJson: Record<string, unknown> } {
  if (Array.isArray(days)) {
    const cleanDays: WorkoutDayWire[] = days.map((d) => ({
      day: d.day,
      focus: sanitizePlainText(d.focus),
      isRest: d.isRest,
      ...(d.exercises ? { exercises: d.exercises.map((e) => ({ name: sanitizePlainText(e.name), sets: e.sets, reps: typeof e.reps === 'string' ? sanitizePlainText(e.reps) : e.reps })) } : {}),
    }));
    return { daysCount: cleanDays.length, planJson: { days: cleanDays } };
  }
  return { daysCount: days, planJson: {} };
}

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters (%, _, \) in user search text. */
export function escapeWorkoutPlanLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Extracts PostgreSQL unique-violation code (23505) safely without `any`. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { code?: unknown; driverError?: { code?: unknown } };
  return errObj.code === '23505' || errObj.driverError?.code === '23505';
}

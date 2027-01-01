// RESPONSIBILITY: Pure framework-free domain normalization and validation helpers for trainer workout plans (Rules 46, 56, 71, 95).
// FLOW: Orchestrator / Mapper -> pure domain functions (zero NestJS/TypeORM/HTTP imports).

import { TRAINER_WORKOUT_PLAN_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';
import {
  TrainerWorkoutPlanInvalidDateRangeException,
  TrainerWorkoutPlanInvalidLevelException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';

import type {
  TrainerWorkoutPlanDbLevel,
  TrainerWorkoutPlanWireLevel,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';

const LEVEL_MAP: Readonly<Record<string, { db: TrainerWorkoutPlanDbLevel; wire: TrainerWorkoutPlanWireLevel }>> = {
  beginner: { db: 'BEGINNER', wire: 'Beginner' },
  intermediate: { db: 'INTERMEDIATE', wire: 'Intermediate' },
  advanced: { db: 'ADVANCED', wire: 'Advanced' },
  'all levels': { db: 'BEGINNER', wire: 'All Levels' },
};

const DB_TO_WIRE_LEVEL: Readonly<Record<string, TrainerWorkoutPlanWireLevel>> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
};

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Normalizes wire/DB level input into canonical PG enum + FE display label. */
export function normalizeWorkoutPlanLevel(raw: string): {
  db: TrainerWorkoutPlanDbLevel;
  wire: TrainerWorkoutPlanWireLevel;
} {
  const key = raw.trim().toLowerCase().replaceAll('_', ' ');
  const mapped = LEVEL_MAP[key];
  if (!mapped) throw new TrainerWorkoutPlanInvalidLevelException();
  return mapped;
}

/** Converts DB enum + optional stored label back to FE wire label. */
export function toWireWorkoutPlanLevel(
  dbLevel: string,
  metaLabel?: string,
): TrainerWorkoutPlanWireLevel {
  if (metaLabel === 'All Levels') return 'All Levels';
  return DB_TO_WIRE_LEVEL[dbLevel.toUpperCase()] ?? 'Beginner';
}

/** Normalizes comma-separated string or array of tags into bounded unique trimmed strings. */
export function normalizeWorkoutPlanTags(raw: string | string[] | undefined): string[] {
  if (raw === undefined) return [];
  const items = Array.isArray(raw) ? raw : raw.split(',');
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    const clean = item.trim().slice(0, TRAINER_WORKOUT_PLAN_BOUNDS.TAG_ITEM_MAX);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= TRAINER_WORKOUT_PLAN_BOUNDS.MAX_TAGS_COUNT) break;
  }
  return result;
}

/** Validates real calendar YYYY-MM-DD strings (rejects e.g. 2025-02-30). */
export function isValidCalendarDate(value: string): boolean {
  if (!DATE_ONLY_PATTERN.test(value)) return false;
  const parts = value.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (year === undefined || month === undefined || day === undefined) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

/** Validates optional startDate/endDate pair and ensures endDate >= startDate. */
export function assertValidWorkoutDateRange(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
): void {
  const start = startDate && startDate.length > 0 ? startDate : null;
  const end = endDate && endDate.length > 0 ? endDate : null;
  if (start !== null && !isValidCalendarDate(start)) {
    throw new TrainerWorkoutPlanInvalidDateRangeException();
  }
  if (end !== null && !isValidCalendarDate(end)) {
    throw new TrainerWorkoutPlanInvalidDateRangeException();
  }
  if (start !== null && end !== null && start > end) {
    throw new TrainerWorkoutPlanInvalidDateRangeException();
  }
}

/** Fits focus text safely into TENANT_DB.workout_plans.goal varchar(80) column. */
export function toDbGoalColumn(focus: string): string {
  return focus.trim().slice(0, TRAINER_WORKOUT_PLAN_BOUNDS.DB_GOAL_MAX);
}

/** Deduplicates UUID array preserving request order. */
export function deduplicateIds(ids: string[]): string[] {
  return Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
}

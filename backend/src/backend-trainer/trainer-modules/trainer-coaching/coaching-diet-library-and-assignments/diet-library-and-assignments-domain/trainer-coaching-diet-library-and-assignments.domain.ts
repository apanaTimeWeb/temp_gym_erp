// RESPONSIBILITY: Pure framework-free meal sanitization and normalization helpers for trainer diet plans (Rules 46, 56).
// FLOW: Orchestrator / Mapper -> pure domain functions (zero NestJS/TypeORM/HTTP imports).

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TRAINER_DIET_BOUNDS } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';

import type {
  TrainerDietMealEntry,
  TrainerDietMealObject,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

function cleanText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = sanitizePlainText(value).slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeMealObject(raw: Record<string, unknown>): TrainerDietMealObject | null {
  const name = cleanText(raw.name, 100);
  const time = cleanText(raw.time, 40);
  const items = cleanText(raw.items, TRAINER_DIET_BOUNDS.MEAL_TEXT_MAX);
  const description = cleanText(raw.description, TRAINER_DIET_BOUNDS.MEAL_TEXT_MAX);
  const calories =
    typeof raw.calories === 'number' && Number.isFinite(raw.calories) && raw.calories >= 0
      ? Math.min(Math.round(raw.calories), TRAINER_DIET_BOUNDS.MACRO_MAX)
      : undefined;
  const foods = Array.isArray(raw.foods)
    ? raw.foods
        .map((food) => cleanText(food, 80))
        .filter((food): food is string => Boolean(food))
        .slice(0, 20)
    : undefined;
  if (!name && !time && !items && !description && calories === undefined && !foods?.length) {
    return null;
  }
  return {
    ...(name ? { name } : {}),
    ...(time ? { time } : {}),
    ...(items ? { items } : {}),
    ...(description ? { description } : {}),
    ...(calories !== undefined ? { calories } : {}),
    ...(foods && foods.length > 0 ? { foods } : {}),
  };
}

/** Sanitizes mixed string/object meal entries matching FE TrainerLibraryDietPlanSchema. */
export function normalizeDietMeals(raw: unknown): TrainerDietMealEntry[] {
  if (!Array.isArray(raw)) return [];
  const meals: TrainerDietMealEntry[] = [];
  for (const item of raw) {
    if (meals.length >= TRAINER_DIET_BOUNDS.MAX_MEALS) break;
    if (typeof item === 'string') {
      const cleaned = cleanText(item, TRAINER_DIET_BOUNDS.MEAL_TEXT_MAX);
      if (cleaned) meals.push(cleaned);
      continue;
    }
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const normalized = normalizeMealObject(item as Record<string, unknown>);
      if (normalized) meals.push(normalized);
    }
  }
  return meals;
}

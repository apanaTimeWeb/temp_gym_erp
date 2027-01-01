// RESPONSIBILITY: Pure domain helpers normalizing exercise difficulty enums between FE labels and PG enum (zero ORM imports, Rule 89).
// FLOW: Services / Mappers -> pure normalization functions.

import type { TrainerExerciseDifficultyDb } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

/** Normalizes FE/client difficulty label to canonical PG enum value (or null if invalid). */
export function normalizeDifficultyToDb(raw: string): TrainerExerciseDifficultyDb | null {
  const upper = raw.trim().toUpperCase();
  if (upper === 'BEGINNER' || upper === 'INTERMEDIATE' || upper === 'ADVANCED') {
    return upper;
  }
  return null;
}

/** Formats canonical PG enum label to FE display value (Beginner | Intermediate | Advanced). */
export function formatDifficultyForUi(dbValue: string): string {
  const upper = dbValue.trim().toUpperCase();
  if (upper === 'INTERMEDIATE') return 'Intermediate';
  if (upper === 'ADVANCED') return 'Advanced';
  return 'Beginner';
}

/** Pure domain model for a gym exercise catalog entry. */
export class TrainerExerciseDomain {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly category: string | undefined,
    public readonly muscleGroup: string[],
    public readonly equipment: string | undefined,
    public readonly difficulty: string,
    public readonly instructions: string | undefined,
    public readonly isActive: boolean,
  ) {}
}

// RESPONSIBILITY: Maps raw TENANT_DB.exercises SQL rows to pure domain model and safe FE wire DTOs (Rules 70, 89).
// FLOW: Repositories -> RawTrainerExerciseRow -> toDomain() -> toWire().

import {
  formatDifficultyForUi,
  TrainerExerciseDomain,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-domain/trainer-coaching-exercise-management.domain';

import type {
  RawTrainerExerciseRow,
  TrainerExerciseWireData,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';

/** Pure mapper isolating PG column shapes from domain and HTTP layers. */
export const TrainerExerciseMapper = {
  /** Maps raw row into pure TrainerExerciseDomain object. */
  toDomain(row: RawTrainerExerciseRow): TrainerExerciseDomain {
    const groups = Array.isArray(row.muscle_groups) && row.muscle_groups.length > 0
      ? row.muscle_groups.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : [row.muscle_group];
    return new TrainerExerciseDomain(
      row.id,
      row.name,
      row.category ?? row.muscle_group,
      groups,
      row.equipment ?? undefined,
      formatDifficultyForUi(row.difficulty),
      row.instructions ?? undefined,
      row.deleted_at === null,
    );
  },

  /** Serializes domain object into FE TrainerWorkoutExerciseSchema shape. */
  toWire(domain: TrainerExerciseDomain): TrainerExerciseWireData {
    return {
      id: domain.id,
      name: domain.name,
      ...(domain.category ? { category: domain.category } : {}),
      muscleGroup: domain.muscleGroup,
      ...(domain.equipment ? { equipment: domain.equipment } : {}),
      difficulty: domain.difficulty,
      ...(domain.instructions ? { instructions: domain.instructions } : {}),
      isActive: domain.isActive,
    };
  },
};

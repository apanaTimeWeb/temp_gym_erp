// RESPONSIBILITY: Pure entity -> wire mapper for exercise-library (Rules 34, 82A, 95).
import type { ExerciseEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';
import type { ExerciseWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';

/** Projects ExerciseEntity to exact FE `ExerciseSnapshot` wire contract (backward compatible with legacy muscleGroup). */
export function toExerciseWire(entity: ExerciseEntity): ExerciseWire {
  const groups =
    Array.isArray(entity.muscleGroups) && entity.muscleGroups.length > 0
      ? entity.muscleGroups
      : entity.muscleGroup
        ? [entity.muscleGroup]
        : [];
  return {
    id: entity.id,
    name: entity.name,
    muscleGroup: groups,
    equipment: entity.equipment ?? 'Bodyweight',
    difficulty: entity.difficulty,
    ...(entity.category !== null ? { category: entity.category } : {}),
    ...(entity.instructions !== null ? { instructions: entity.instructions } : {}),
  };
}

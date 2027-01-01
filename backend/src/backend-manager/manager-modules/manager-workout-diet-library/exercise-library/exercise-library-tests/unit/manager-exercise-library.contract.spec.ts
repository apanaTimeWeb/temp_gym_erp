// RESPONSIBILITY: Contract tests for 8-state scenarios, muscle normalization, fallback mapper & RAG markdown (Rules 95, 117).
import {
  escapeExerciseLikePattern,
  normalizeMuscleGroups,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-domain/manager-exercise-library.domain';
import {
  mapExerciseDetailToRag,
  mapExercisesListToRag,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-mappers/manager-exercise-library-rag.mapper';
import { toExerciseWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-mappers/manager-exercise-library.mapper';
import { EXERCISE_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-tests/fixtures/manager-exercise-library-mock-scenarios';
import { buildSeededExerciseEntity } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-tests/harness/exercise-library.seed';

describe('ManagerExerciseLibrary Contracts', () => {
  it('exposes all 8 canonical mock scenarios', () => {
    expect(Object.keys(EXERCISE_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE', 'EMPTY', 'FORBIDDEN', 'NOT_FOUND', 'SERVER_500', 'TIMEOUT', 'UNAUTHORIZED', 'VALIDATION_ERROR',
    ]);
  });

  it('deduplicates muscle groups and falls back cleanly to legacy muscleGroup column', () => {
    expect(normalizeMuscleGroups([' Quads ', 'quads', 'Glutes', ''])).toEqual(['Quads', 'Glutes']);
    expect(escapeExerciseLikePattern('100%_curl\\a')).toBe('100\\%\\_curl\\\\a');
    const legacy = toExerciseWire(buildSeededExerciseEntity({ muscleGroups: [] }));
    expect(legacy.muscleGroup).toEqual(['Quads']);
  });

  it('renders RAG markdown projections cleanly', () => {
    const wire = toExerciseWire(buildSeededExerciseEntity());
    expect(mapExercisesListToRag({ exercises: [wire], total: 1 })).toContain('Barbell Squat');
    expect(mapExerciseDetailToRag(wire)).toContain('INTERMEDIATE');
  });
});

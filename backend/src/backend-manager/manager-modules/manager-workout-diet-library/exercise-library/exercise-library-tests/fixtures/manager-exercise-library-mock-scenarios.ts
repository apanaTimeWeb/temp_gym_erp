// RESPONSIBILITY: 8-state canonical mock scenario catalog for exercise-library tests (Rule 112, Gate 9).
import { HttpStatus } from '@nestjs/common';

import { EXERCISE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library.constants';
import { ExerciseDifficulty } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';

import type { ExerciseWire } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-types/manager-exercise-library.types';

export type ExerciseMockScenarioKey = 'ACTIVE' | 'EMPTY' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'SERVER_500' | 'TIMEOUT';

const SAMPLE_EXERCISE: ExerciseWire = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Barbell Squat',
  muscleGroup: ['Quads', 'Glutes'],
  equipment: 'Barbell',
  difficulty: ExerciseDifficulty.INTERMEDIATE,
  category: 'Strength',
};

export const EXERCISE_MOCK_SCENARIOS: Record<ExerciseMockScenarioKey, { statusCode: HttpStatus; success: boolean; errorCode?: string; data: { exercises: ExerciseWire[]; total: number } | null }> = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: { exercises: [SAMPLE_EXERCISE], total: 1 } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { exercises: [], total: 0 } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, errorCode: EXERCISE_ERROR_CODES.UNAUTHENTICATED, data: null },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, errorCode: 'AUTH.ROLE.FORBIDDEN', data: null },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, errorCode: EXERCISE_ERROR_CODES.NOT_FOUND, data: null },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, errorCode: EXERCISE_ERROR_CODES.INVALID_ID, data: null },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, errorCode: EXERCISE_ERROR_CODES.QUERY_FAILED, data: null },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, errorCode: 'SYSTEM.REQUEST.TIMEOUT', data: null },
};

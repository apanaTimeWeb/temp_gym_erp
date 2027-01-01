// RESPONSIBILITY: Canonical 8-state offline mock response catalog for trainer exercise management (Rules 28, 82, 94, 101).
// FLOW: Contract specs & standalone harness -> TRAINER_EXERCISE_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_EXERCISE_ERROR_CODES,
  TRAINER_EXERCISE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';

import type { TrainerExerciseListWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';
import type { ApiResponse } from '@/core/types/api-response.types';

export const MOCK_EXERCISE_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440060';

export const MOCK_TRAINER_EXERCISE_LIST: TrainerExerciseListWireData = {
  exercises: [
    {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1',
      name: 'Barbell Squat',
      category: 'Strength',
      muscleGroup: ['Quadriceps'],
      equipment: 'Barbell',
      difficulty: 'Intermediate',
      instructions: 'Keep torso braced and descend below parallel.',
      isActive: true,
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
  sortBy: 'name',
  sortDirection: 'asc',
};

export const TRAINER_EXERCISE_MOCK_SCENARIOS: Readonly<
  Record<
    | 'ACTIVE'
    | 'EMPTY'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'SERVER_500'
    | 'TIMEOUT',
    ApiResponse<TrainerExerciseListWireData | null>
  >
> = {
  ACTIVE: { success: true, message: TRAINER_EXERCISE_MESSAGES.LIST_LOADED, data: MOCK_TRAINER_EXERCISE_LIST, meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false }, requestId: MOCK_EXERCISE_REQUEST_ID },
  EMPTY: { success: true, message: TRAINER_EXERCISE_MESSAGES.LIST_LOADED, data: { exercises: [], total: 0, page: 1, limit: 10, sortBy: 'name', sortDirection: 'asc' }, meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false }, requestId: MOCK_EXERCISE_REQUEST_ID },
  UNAUTHORIZED: { success: false, message: TRAINER_EXERCISE_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_EXERCISE_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: MOCK_EXERCISE_REQUEST_ID },
  FORBIDDEN: { success: false, message: 'Verified tenant gym scope is required.', data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING, statusCode: HttpStatus.FORBIDDEN, requestId: MOCK_EXERCISE_REQUEST_ID },
  NOT_FOUND: { success: false, message: TRAINER_EXERCISE_MESSAGES.NOT_FOUND, data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: TRAINER_EXERCISE_ERROR_CODES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND, requestId: MOCK_EXERCISE_REQUEST_ID },
  VALIDATION_ERROR: { success: false, message: 'Validation failed.', data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED, statusCode: HttpStatus.BAD_REQUEST, requestId: MOCK_EXERCISE_REQUEST_ID, validationErrors: [{ field: 'name', message: 'name must be longer than or equal to 2 characters' }] },
  SERVER_500: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: MOCK_EXERCISE_REQUEST_ID },
  TIMEOUT: { success: false, message: 'The request timed out. Please retry.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: MOCK_EXERCISE_REQUEST_ID },
};

// RESPONSIBILITY: Canonical 8-state mock catalog for offline diet library testing (Rule 11, 14-Gate Freeze #9).
// FLOW: Unit tests / standalone harness -> 8 canonical ApiResponse<T> envelopes using HttpStatus enums.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_DIET_ERROR_CODES,
  TRAINER_DIET_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';

import type { TrainerDietPlanListWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';

export const DIET_FIXTURE_REQUEST_ID = '00000000-0000-4000-8000-000000000801';

export const DIET_ACTIVE_DATA: TrainerDietPlanListWireData = {
  dietPlans: [
    {
      id: '00000000-0000-4000-8000-000000000811',
      name: 'Lean Protein Plan',
      goal: 'Weight Loss',
      calories: 1800,
      protein: 150,
      carbs: 140,
      fats: 55,
      description: 'High-protein plan for gradual fat loss.',
      meals: ['Protein oats', 'Chicken rice bowl'],
      isActive: true,
    },
  ],
  total: 1,
};

export const DIET_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_DIET_MESSAGES.LIST_LOADED, data: DIET_ACTIVE_DATA, requestId: DIET_FIXTURE_REQUEST_ID } },
  EMPTY: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_DIET_MESSAGES.LIST_LOADED, data: { dietPlans: [], total: 0 }, requestId: DIET_FIXTURE_REQUEST_ID } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, body: { success: false, message: TRAINER_DIET_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_DIET_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: DIET_FIXTURE_REQUEST_ID } },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, body: { success: false, message: TRAINER_DIET_MESSAGES.MEMBER_NOT_ASSIGNED, data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: TRAINER_DIET_ERROR_CODES.MEMBER_NOT_ASSIGNED, statusCode: HttpStatus.FORBIDDEN, requestId: DIET_FIXTURE_REQUEST_ID } },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, body: { success: false, message: TRAINER_DIET_MESSAGES.NOT_FOUND, data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: TRAINER_DIET_ERROR_CODES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND, requestId: DIET_FIXTURE_REQUEST_ID } },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, body: { success: false, message: 'Validation failed.', data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED, statusCode: HttpStatus.BAD_REQUEST, requestId: DIET_FIXTURE_REQUEST_ID, validationErrors: [{ field: 'calories', message: 'calories must not be less than 1' }] } },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, body: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: DIET_FIXTURE_REQUEST_ID } },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, body: { success: false, message: 'Request timed out.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: DIET_FIXTURE_REQUEST_ID } },
} as const;

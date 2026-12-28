// RESPONSIBILITY: 8-state mock scenario catalog for library-diet-plans standalone testing (Gate 9, Rule 112).
import { HttpStatus } from '@nestjs/common';

import { DIET_PLAN_ERROR_CODES } from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';

export const DIET_PLAN_MOCK_SCENARIOS = {
  ACTIVE: { status: HttpStatus.OK, data: { dietPlans: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Lean Weight Loss', goal: 'Weight Loss', calories: 1600, protein: 120, carbs: 150, fats: 45, meals: ['Breakfast', 'Lunch', 'Dinner'], isActive: true, deletionRequested: false }], total: 1 } },
  EMPTY: { status: HttpStatus.OK, data: { dietPlans: [], total: 0 } },
  UNAUTHORIZED: { status: HttpStatus.UNAUTHORIZED, errorCode: DIET_PLAN_ERROR_CODES.UNAUTHENTICATED },
  FORBIDDEN: { status: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { status: HttpStatus.NOT_FOUND, errorCode: DIET_PLAN_ERROR_CODES.NOT_FOUND },
  VALIDATION_ERROR: { status: HttpStatus.BAD_REQUEST, errorCode: DIET_PLAN_ERROR_CODES.INVALID_ID },
  SERVER_500: { status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: DIET_PLAN_ERROR_CODES.QUERY_FAILED },
  TIMEOUT: { status: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'INFRA.DATABASE.TIMEOUT' },
} as const;

// RESPONSIBILITY: 8-state mock scenario catalog for workout-plan-management standalone testing (Gate 9, Rule 112).
import { HttpStatus } from '@nestjs/common';

import { WORKOUT_PLAN_ERROR_CODES } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';
import { WorkoutPlanLevel } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';

export const WORKOUT_PLAN_MOCK_SCENARIOS = {
  ACTIVE: { status: HttpStatus.OK, data: { workouts: [{ id: '11111111-1111-4111-8111-111111111111', name: 'Upper/Lower Split', level: WorkoutPlanLevel.INTERMEDIATE, days: 4, exercises: 24, focus: 'Hypertrophy', duration: '8 weeks', tags: ['strength'], isActive: true }], total: 1 } },
  EMPTY: { status: HttpStatus.OK, data: { workouts: [], total: 0 } },
  UNAUTHORIZED: { status: HttpStatus.UNAUTHORIZED, errorCode: WORKOUT_PLAN_ERROR_CODES.UNAUTHENTICATED },
  FORBIDDEN: { status: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { status: HttpStatus.NOT_FOUND, errorCode: WORKOUT_PLAN_ERROR_CODES.NOT_FOUND },
  VALIDATION_ERROR: { status: HttpStatus.BAD_REQUEST, errorCode: WORKOUT_PLAN_ERROR_CODES.INVALID_ID },
  SERVER_500: { status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: WORKOUT_PLAN_ERROR_CODES.QUERY_FAILED },
  TIMEOUT: { status: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'INFRA.DATABASE.TIMEOUT' },
} as const;

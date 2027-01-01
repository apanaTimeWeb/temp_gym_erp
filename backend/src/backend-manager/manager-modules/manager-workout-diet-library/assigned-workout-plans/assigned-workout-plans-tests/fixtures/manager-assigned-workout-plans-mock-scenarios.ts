// RESPONSIBILITY: 8-state mock scenario catalog for assigned-workout-plans standalone testing (Gate 9, Rule 112).
import { HttpStatus } from '@nestjs/common';

import { ASSIGNED_WORKOUT_PLANS_ERROR_CODES } from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-constants/manager-assigned-workout-plans.constants';

export const ASSIGNED_WORKOUT_PLANS_MOCK_SCENARIOS = {
  ACTIVE: { status: HttpStatus.OK, data: [{ id: '11111111-1111-4111-8111-111111111111', memberName: 'Amit Sharma', planName: 'Upper/Lower Split', assignedBy: 'UNSPECIFIED', startDate: '2026-09-01' }] },
  EMPTY: { status: HttpStatus.OK, data: [] },
  UNAUTHORIZED: { status: HttpStatus.UNAUTHORIZED, errorCode: ASSIGNED_WORKOUT_PLANS_ERROR_CODES.UNAUTHENTICATED },
  FORBIDDEN: { status: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { status: HttpStatus.NOT_FOUND, errorCode: 'WORKOUTS.ASSIGNMENT.NOT_FOUND' },
  VALIDATION_ERROR: { status: HttpStatus.BAD_REQUEST, errorCode: 'REQUEST.VALIDATION.FAILED' },
  SERVER_500: { status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: ASSIGNED_WORKOUT_PLANS_ERROR_CODES.QUERY_FAILED },
  TIMEOUT: { status: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'INFRA.DATABASE.TIMEOUT' },
} as const;

// RESPONSIBILITY: 8-state canonical mock scenario catalog for pt-assignments tests (Rule 112, Gate 9).
// FLOW: Unit tests & standalone harness -> PT_MOCK_SCENARIOS (never imported by production runtime).

import { HttpStatus } from '@nestjs/common';

import { PT_ASSIGNMENT_ERROR_CODES } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';
import {
  PtAssignmentStatus,
  PtPaymentStatus,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-assignment.entity';

import type { PtAssignmentWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';

export type PtMockScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

const SAMPLE_ASSIGNMENT: PtAssignmentWire = {
  id: '11111111-1111-4111-8111-111111111111',
  memberId: '22222222-2222-4222-8222-222222222222',
  memberName: 'Arjun Sharma',
  trainerId: '33333333-3333-4333-8333-333333333333',
  trainerName: 'Rohan Coach',
  packageId: '44444444-4444-4444-8444-444444444444',
  packageName: '12 Session Transformation',
  totalSessions: 12,
  completedSessions: 2,
  sessionsRemaining: 10,
  startDate: '2026-12-01',
  endDate: '2026-12-31',
  paymentStatus: PtPaymentStatus.PAID,
  amountPaid: 1200000,
  totalAmount: 1200000,
  currency: 'INR',
  status: PtAssignmentStatus.ACTIVE,
};

/** 8-state mock response envelope catalog matching ApiResponse<T>. */
export const PT_MOCK_SCENARIOS: Record<
  PtMockScenarioKey,
  { statusCode: HttpStatus; success: boolean; errorCode?: string; data: { assignments: PtAssignmentWire[]; total: number; page: number; limit: number } | null }
> = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: { assignments: [SAMPLE_ASSIGNMENT], total: 1, page: 1, limit: 10 } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { assignments: [], total: 0, page: 1, limit: 10 } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, errorCode: PT_ASSIGNMENT_ERROR_CODES.UNAUTHENTICATED, data: null },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, errorCode: 'AUTH.ROLE.FORBIDDEN', data: null },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, errorCode: PT_ASSIGNMENT_ERROR_CODES.NOT_FOUND, data: null },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, errorCode: PT_ASSIGNMENT_ERROR_CODES.INVALID_ID, data: null },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, errorCode: PT_ASSIGNMENT_ERROR_CODES.QUERY_FAILED, data: null },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, errorCode: 'SYSTEM.REQUEST.TIMEOUT', data: null },
};

// RESPONSIBILITY: Canonical 8-state offline mock scenario catalog for dashboard-overview (Rule 11, 14-Gate #9).
// FLOW: Jest contract/unit tests & standalone harness -> canonical ApiResponse<T> envelopes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_DASHBOARD_ERROR_CODES,
  TRAINER_DASHBOARD_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-constants/trainer-dashboard-overview.constants';

import type { TrainerDashboardStatsWire } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-types/trainer-dashboard-overview.types';

export const DASHBOARD_ACTIVE_DATA: TrainerDashboardStatsWire = {
  todaysSessions: 4,
  completedSessions: 3,
  pendingSessions: 1,
  myMembersCount: 12,
  todaysAttendance: 7,
  pendingWorkoutPlans: 2,
  memberGoalCompletionRate: 75,
  goalCompletionTrend: [],
  recentMemberProgress: [{ id: 'p1', name: 'Rahul Sharma', detail: 'Weight logged: 72.5 kg', time: '2026-12-28' }],
  upcomingSessions: [{ id: 's1', name: 'Neha Gupta', time: '14:00', type: 'PT' }],
  membersByPlan: [{ plan: 'Gold', count: 8 }, { plan: 'Basic', count: 4 }],
  recentMembers: [{ id: 'm1', name: 'Rahul Sharma', plan: 'Gold', status: 'ACTIVE', joinDate: '2026-12-01' }],
  trainerProfile: { id: '22222222-2222-4222-8222-222222222201', name: 'Aarav Trainer', shiftStart: '06:00', shiftEnd: '14:00' },
};

export const DASHBOARD_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: TRAINER_DASHBOARD_MESSAGES.STATS_FETCHED, data: DASHBOARD_ACTIVE_DATA, requestId: 'req-dash-active' },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_DASHBOARD_MESSAGES.STATS_FETCHED,
    data: {
      todaysSessions: 0,
      completedSessions: 0,
      pendingSessions: 0,
      myMembersCount: 0,
      todaysAttendance: 0,
      pendingWorkoutPlans: 0,
      memberGoalCompletionRate: 0,
      goalCompletionTrend: [],
      recentMemberProgress: [],
      upcomingSessions: [],
      membersByPlan: [],
      recentMembers: [],
      trainerProfile: { id: '22222222-2222-4222-8222-222222222201', name: 'Aarav Trainer' },
    },
    requestId: 'req-dash-empty',
  },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication is required to view dashboard.', data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_DASHBOARD_ERROR_CODES.UNAUTHENTICATED, requestId: 'req-dash-401' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Access denied.', data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: 'SYSTEM.ACCESS.FORBIDDEN', requestId: 'req-dash-403' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Trainer staff profile was not found for this gym.', data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: TRAINER_DASHBOARD_ERROR_CODES.STAFF_MISSING, requestId: 'req-dash-404' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Dashboard end date must be greater than or equal to start date.', data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: TRAINER_DASHBOARD_ERROR_CODES.INVALID_DATE_RANGE, validationErrors: [{ field: 'endDate', message: 'must be >= startDate' }], requestId: 'req-dash-400' },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Internal server error.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: 'SYSTEM.INTERNAL.ERROR', requestId: 'req-dash-500' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Request timed out.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', requestId: 'req-dash-504' },
} as const;

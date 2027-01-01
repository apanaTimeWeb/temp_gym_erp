// RESPONSIBILITY: 8-state canonical mock scenario catalog for trainer-schedule tests (Rule 112, Gate 9).
import { HttpStatus } from '@nestjs/common';

import { SHIFT_ERROR_CODES } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';

import type { ScheduleOverviewWire } from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-types/manager-trainer-schedule.types';

export type ScheduleMockScenarioKey =
  | 'ACTIVE' | 'EMPTY' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'VALIDATION_ERROR' | 'SERVER_500' | 'TIMEOUT';

const SAMPLE_OVERVIEW: ScheduleOverviewWire = {
  trainers: [
    {
      trainerId: '11111111-1111-4111-8111-111111111111',
      trainerName: 'Rohan Coach',
      trainerRole: 'TRAINER',
      isActive: true,
      totalShiftsPerWeek: 1,
      totalHoursPerWeek: 8,
      shifts: [{
        id: '22222222-2222-4222-8222-222222222222',
        trainerId: '11111111-1111-4111-8111-111111111111',
        trainerName: 'Rohan Coach',
        trainerRole: 'TRAINER',
        day: 'Monday',
        startTime: '06:00',
        endTime: '14:00',
        status: 'Active',
      }],
    },
  ],
  kpis: { totalTrainers: 1, trainersOnDutyToday: 1, trainersOnLeaveToday: 0, totalShiftsThisWeek: 1, totalClassesThisWeek: 3, avgOccupancyRate: 30, totalEnrolledMembers: 3 },
};

export const SCHEDULE_MOCK_SCENARIOS: Record<ScheduleMockScenarioKey, { statusCode: HttpStatus; success: boolean; errorCode?: string; data: ScheduleOverviewWire | null }> = {
  ACTIVE: { statusCode: HttpStatus.OK, success: true, data: SAMPLE_OVERVIEW },
  EMPTY: { statusCode: HttpStatus.OK, success: true, data: { trainers: [], kpis: { totalTrainers: 0, trainersOnDutyToday: 0, trainersOnLeaveToday: 0, totalShiftsThisWeek: 0, totalClassesThisWeek: 0, avgOccupancyRate: 0, totalEnrolledMembers: 0 } } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, errorCode: SHIFT_ERROR_CODES.UNAUTHENTICATED, data: null },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, errorCode: 'AUTH.ROLE.FORBIDDEN', data: null },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, errorCode: SHIFT_ERROR_CODES.NOT_FOUND, data: null },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, errorCode: SHIFT_ERROR_CODES.INVALID_ID, data: null },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, errorCode: SHIFT_ERROR_CODES.QUERY_FAILED, data: null },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, errorCode: 'SYSTEM.REQUEST.TIMEOUT', data: null },
};

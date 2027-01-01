// RESPONSIBILITY: Canonical 8-state mock catalog for offline weekly availability testing (Rule 11, 14-Gate Freeze #9).
// FLOW: Unit tests / standalone harness -> 8 canonical ApiResponse<T> envelopes using HttpStatus enums.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_AVAILABILITY_ERROR_CODES,
  TRAINER_AVAILABILITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';

import type { TrainerScheduleWireData } from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-types/trainer-operations-weekly-availability.types';

export const AVAIL_FIXTURE_REQUEST_ID = '00000000-0000-4000-8000-000000001201';

export const AVAIL_ACTIVE_DATA: TrainerScheduleWireData = {
  availability: [
    { day: 'Monday', isAvailable: true, startTime: '06:00', endTime: '18:00' },
    { day: 'Tuesday', isAvailable: true, startTime: '06:00', endTime: '18:00' },
    { day: 'Wednesday', isAvailable: true, startTime: '06:00', endTime: '18:00' },
    { day: 'Thursday', isAvailable: true, startTime: '06:00', endTime: '18:00' },
    { day: 'Friday', isAvailable: true, startTime: '06:00', endTime: '18:00' },
    { day: 'Saturday', isAvailable: false, startTime: '06:00', endTime: '12:00' },
    { day: 'Sunday', isAvailable: false, startTime: '00:00', endTime: '00:01' },
  ],
  leaves: [],
};

export const AVAIL_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_AVAILABILITY_MESSAGES.SCHEDULE_LOADED, data: AVAIL_ACTIVE_DATA, requestId: AVAIL_FIXTURE_REQUEST_ID } },
  EMPTY: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_AVAILABILITY_MESSAGES.SCHEDULE_LOADED, data: { availability: AVAIL_ACTIVE_DATA.availability, leaves: [] }, requestId: AVAIL_FIXTURE_REQUEST_ID } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, body: { success: false, message: TRAINER_AVAILABILITY_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_AVAILABILITY_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: AVAIL_FIXTURE_REQUEST_ID } },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, body: { success: false, message: TRAINER_AVAILABILITY_MESSAGES.STAFF_PROFILE_MISSING, data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: TRAINER_AVAILABILITY_ERROR_CODES.STAFF_PROFILE_MISSING, statusCode: HttpStatus.FORBIDDEN, requestId: AVAIL_FIXTURE_REQUEST_ID } },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, body: { success: false, message: 'Resource not found.', data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'TRAINER_AVAILABILITY.ITEM.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND, requestId: AVAIL_FIXTURE_REQUEST_ID } },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, body: { success: false, message: TRAINER_AVAILABILITY_MESSAGES.INVALID_DAYS, data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: TRAINER_AVAILABILITY_ERROR_CODES.INVALID_DAYS, statusCode: HttpStatus.BAD_REQUEST, requestId: AVAIL_FIXTURE_REQUEST_ID, validationErrors: [{ field: 'days', message: TRAINER_AVAILABILITY_MESSAGES.INVALID_DAYS }] } },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, body: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: AVAIL_FIXTURE_REQUEST_ID } },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, body: { success: false, message: 'Request timed out.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: AVAIL_FIXTURE_REQUEST_ID } },
} as const;

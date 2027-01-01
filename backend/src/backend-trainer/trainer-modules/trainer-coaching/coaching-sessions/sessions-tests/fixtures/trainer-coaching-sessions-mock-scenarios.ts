// RESPONSIBILITY: Canonical 8-state mock catalog for offline coaching sessions testing (Rule 11, 14-Gate Freeze #9).
// FLOW: Unit tests / standalone harness -> 8 canonical ApiResponse<T> envelopes using HttpStatus enums.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_SESSION_ERROR_CODES,
  TRAINER_SESSION_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';

import type { TrainerSessionWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';

export const SESSION_FIXTURE_REQUEST_ID = '00000000-0000-4000-8000-000000000901';

export const SESSION_ACTIVE_DATA: TrainerSessionWireData[] = [
  {
    id: '00000000-0000-4000-8000-000000000911',
    title: 'PT - Rahul Sharma',
    type: 'PT',
    time: '09:00',
    sessionDate: '2026-12-28',
    duration: '60 min',
    status: 'Upcoming',
    attendees: 0,
    member: 'Rahul Sharma',
    isOnline: false,
    enrolledMembers: [{ id: '00000000-0000-4000-8000-000000000050', name: 'Rahul Sharma' }],
    trainerNotes: 'Location: Studio A',
  },
];

export const SESSION_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_SESSION_MESSAGES.LIST_LOADED, data: SESSION_ACTIVE_DATA, requestId: SESSION_FIXTURE_REQUEST_ID } },
  EMPTY: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_SESSION_MESSAGES.LIST_LOADED, data: [], requestId: SESSION_FIXTURE_REQUEST_ID } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, body: { success: false, message: TRAINER_SESSION_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_SESSION_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: SESSION_FIXTURE_REQUEST_ID } },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, body: { success: false, message: TRAINER_SESSION_MESSAGES.MEMBER_NOT_ASSIGNED, data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: TRAINER_SESSION_ERROR_CODES.MEMBER_NOT_ASSIGNED, statusCode: HttpStatus.FORBIDDEN, requestId: SESSION_FIXTURE_REQUEST_ID } },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, body: { success: false, message: TRAINER_SESSION_MESSAGES.NOT_FOUND, data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: TRAINER_SESSION_ERROR_CODES.NOT_FOUND, statusCode: HttpStatus.NOT_FOUND, requestId: SESSION_FIXTURE_REQUEST_ID } },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, body: { success: false, message: 'Validation failed.', data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED, statusCode: HttpStatus.BAD_REQUEST, requestId: SESSION_FIXTURE_REQUEST_ID, validationErrors: [{ field: 'date', message: 'date must be YYYY-MM-DD' }] } },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, body: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: SESSION_FIXTURE_REQUEST_ID } },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, body: { success: false, message: 'Request timed out.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: SESSION_FIXTURE_REQUEST_ID } },
} as const;

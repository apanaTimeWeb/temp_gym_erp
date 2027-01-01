// RESPONSIBILITY: Canonical 8-state mock catalog for offline individual progress testing (Rule 11, 14-Gate Freeze #9).
// FLOW: Unit tests / standalone harness -> 8 canonical ApiResponse<T> envelopes using HttpStatus enums.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_PROGRESS_ERROR_CODES,
  TRAINER_PROGRESS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';

import type { ProgressEntriesListWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';

export const PROGRESS_FIXTURE_REQUEST_ID = '00000000-0000-4000-8000-000000001001';

export const PROGRESS_ACTIVE_DATA: ProgressEntriesListWireData = {
  entries: [
    {
      id: '00000000-0000-4000-8000-000000001011',
      memberId: '00000000-0000-4000-8000-000000000050',
      date: '2026-12-28',
      weightKg: 75.5,
      heightCm: 175,
      bmi: 24.65,
      bodyFatPercent: 18.2,
      muscleMassKg: 34.1,
      chestCm: 98,
      waistCm: 82,
      hipCm: 96,
      notes: null,
      recordedBy: 'Coach Arjun',
      bloodPressure: null,
      restingHeartRate: null,
      vo2Max: null,
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};

export const PROGRESS_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_PROGRESS_MESSAGES.ENTRIES_LOADED, data: PROGRESS_ACTIVE_DATA, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
  EMPTY: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_PROGRESS_MESSAGES.ENTRIES_LOADED, data: { entries: [], total: 0, page: 1, limit: 10 }, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, body: { success: false, message: TRAINER_PROGRESS_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_PROGRESS_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, body: { success: false, message: TRAINER_PROGRESS_MESSAGES.MEMBER_NOT_ASSIGNED, data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: TRAINER_PROGRESS_ERROR_CODES.MEMBER_NOT_ASSIGNED, statusCode: HttpStatus.FORBIDDEN, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, body: { success: false, message: TRAINER_PROGRESS_MESSAGES.ENTRY_NOT_FOUND, data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: TRAINER_PROGRESS_ERROR_CODES.ENTRY_NOT_FOUND, statusCode: HttpStatus.NOT_FOUND, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, body: { success: false, message: 'Validation failed.', data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED, statusCode: HttpStatus.BAD_REQUEST, requestId: PROGRESS_FIXTURE_REQUEST_ID, validationErrors: [{ field: 'weightKg', message: 'weightKg must not be less than 30' }] } },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, body: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, body: { success: false, message: 'Request timed out.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: PROGRESS_FIXTURE_REQUEST_ID } },
} as const;

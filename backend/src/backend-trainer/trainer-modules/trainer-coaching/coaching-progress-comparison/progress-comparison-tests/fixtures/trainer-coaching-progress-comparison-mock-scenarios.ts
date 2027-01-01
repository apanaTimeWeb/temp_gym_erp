// RESPONSIBILITY: Canonical 8-state mock catalog for offline progress comparison testing (Rule 11, 14-Gate Freeze #9).
// FLOW: Unit tests / standalone harness -> 8 canonical ApiResponse<T> envelopes using HttpStatus enums.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_COMPARISON_ERROR_CODES,
  TRAINER_COMPARISON_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-constants/trainer-coaching-progress-comparison.constants';

import type { ComparisonMemberSnapshotWireData } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-types/trainer-coaching-progress-comparison.types';

export const COMP_FIXTURE_REQUEST_ID = '00000000-0000-4000-8000-000000001101';

export const COMP_ACTIVE_DATA: ComparisonMemberSnapshotWireData[] = [
  {
    memberId: '00000000-0000-4000-8000-000000000051',
    memberName: 'Aarav Sharma',
    latestWeightKg: 74,
    latestBmi: 24.16,
    latestBodyFatPercent: 17.5,
    latestMuscleMassKg: 35,
    weightChangeKg: -3.5,
    bodyFatChange: -1.5,
    muscleMassChange: 1.2,
    totalEntries: 3,
    trend: 'improving',
  },
];

export const COMP_MOCK_SCENARIOS = {
  ACTIVE: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_COMPARISON_MESSAGES.SNAPSHOTS_LOADED, data: COMP_ACTIVE_DATA, requestId: COMP_FIXTURE_REQUEST_ID } },
  EMPTY: { statusCode: HttpStatus.OK, body: { success: true, message: TRAINER_COMPARISON_MESSAGES.SNAPSHOTS_LOADED, data: [], requestId: COMP_FIXTURE_REQUEST_ID } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, body: { success: false, message: TRAINER_COMPARISON_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_COMPARISON_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: COMP_FIXTURE_REQUEST_ID } },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, body: { success: false, message: TRAINER_COMPARISON_MESSAGES.MEMBER_NOT_ASSIGNED, data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: TRAINER_COMPARISON_ERROR_CODES.MEMBER_NOT_ASSIGNED, statusCode: HttpStatus.FORBIDDEN, requestId: COMP_FIXTURE_REQUEST_ID } },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, body: { success: false, message: 'Resource not found.', data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: 'TRAINER_COMPARISON.ITEM.NOT_FOUND', statusCode: HttpStatus.NOT_FOUND, requestId: COMP_FIXTURE_REQUEST_ID } },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, body: { success: false, message: TRAINER_COMPARISON_MESSAGES.INVALID_MEMBER_IDS, data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: TRAINER_COMPARISON_ERROR_CODES.INVALID_MEMBER_IDS, statusCode: HttpStatus.BAD_REQUEST, requestId: COMP_FIXTURE_REQUEST_ID, validationErrors: [{ field: 'memberIds', message: 'Provide between 1 and 10 valid member UUIDs.' }] } },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, body: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: COMP_FIXTURE_REQUEST_ID } },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, body: { success: false, message: 'Request timed out.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: COMP_FIXTURE_REQUEST_ID } },
} as const;

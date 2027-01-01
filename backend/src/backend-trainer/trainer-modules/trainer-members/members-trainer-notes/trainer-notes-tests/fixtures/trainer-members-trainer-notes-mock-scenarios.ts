// RESPONSIBILITY: Canonical 8-state offline mock response catalog for trainer notes (Rules 28, 82, 101).
// FLOW: Contract specs & standalone harness -> TRAINER_NOTES_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_NOTES_ERROR_CODES,
  TRAINER_NOTES_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-constants/trainer-members-trainer-notes.constants';

import type { TrainerNotesSelectorWireData } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-types/trainer-members-trainer-notes.types';
import type { ApiResponse } from '@/core/types/api-response.types';

export const MOCK_NOTES_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440050';

export const MOCK_NOTES_SELECTOR_DATA: TrainerNotesSelectorWireData = {
  members: [{ id: '77777777-7777-4777-8777-777777777771', name: 'Rohan Sharma', status: 'ACTIVE' }],
};

export const TRAINER_NOTES_MOCK_SCENARIOS: Readonly<
  Record<
    | 'ACTIVE'
    | 'EMPTY'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'SERVER_500'
    | 'TIMEOUT',
    ApiResponse<TrainerNotesSelectorWireData | null>
  >
> = {
  ACTIVE: { success: true, message: TRAINER_NOTES_MESSAGES.SELECTOR_LOADED, data: MOCK_NOTES_SELECTOR_DATA, requestId: MOCK_NOTES_REQUEST_ID },
  EMPTY: { success: true, message: TRAINER_NOTES_MESSAGES.SELECTOR_LOADED, data: { members: [] }, requestId: MOCK_NOTES_REQUEST_ID },
  UNAUTHORIZED: { success: false, message: TRAINER_NOTES_MESSAGES.UNAUTHENTICATED, data: null, error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: TRAINER_NOTES_ERROR_CODES.UNAUTHENTICATED, statusCode: HttpStatus.UNAUTHORIZED, requestId: MOCK_NOTES_REQUEST_ID },
  FORBIDDEN: { success: false, message: 'Verified tenant gym scope is required.', data: null, error: ERROR_CATEGORIES.FORBIDDEN, errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING, statusCode: HttpStatus.FORBIDDEN, requestId: MOCK_NOTES_REQUEST_ID },
  NOT_FOUND: { success: false, message: TRAINER_NOTES_MESSAGES.NOTE_NOT_FOUND, data: null, error: ERROR_CATEGORIES.NOT_FOUND, errorCode: TRAINER_NOTES_ERROR_CODES.NOTE_NOT_FOUND, statusCode: HttpStatus.NOT_FOUND, requestId: MOCK_NOTES_REQUEST_ID },
  VALIDATION_ERROR: { success: false, message: 'Validation failed.', data: null, error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED, statusCode: HttpStatus.BAD_REQUEST, requestId: MOCK_NOTES_REQUEST_ID, validationErrors: [{ field: 'text', message: 'text must be longer than or equal to 1 characters' }] },
  SERVER_500: { success: false, message: 'An unexpected error occurred.', data: null, error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, requestId: MOCK_NOTES_REQUEST_ID },
  TIMEOUT: { success: false, message: 'The request timed out. Please retry.', data: null, error: ERROR_CATEGORIES.TIMEOUT, errorCode: 'SYSTEM.REQUEST.TIMEOUT', statusCode: HttpStatus.GATEWAY_TIMEOUT, requestId: MOCK_NOTES_REQUEST_ID },
};

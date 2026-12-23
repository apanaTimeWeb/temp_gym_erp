// RESPONSIBILITY: Implements canonical 8-state mock scenario catalog for landing-contact (Gate 9 & Sec 20).
// FLOW: Unit tests & offline harness -> LANDING_CONTACT_MOCK_SCENARIOS -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

import { PublicContactStatus } from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';

const SAMPLE_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440011';

/** Standard 8-state mock scenario catalog required for every autonomous sub-module (Gate 9). */
export const LANDING_CONTACT_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.CREATED,
    body: {
      success: true as const,
      message: 'Contact inquiry submitted successfully.',
      data: null,
      requestId: SAMPLE_REQUEST_ID,
    },
    fixtureRecord: {
      id: '550e8400-e29b-41d4-a716-446655440020',
      name: 'Priya Singh',
      email: 'priya@example.com',
      message: 'Looking for corporate membership packages for 40 employees.',
      status: PublicContactStatus.NEW,
    },
  },
  EMPTY: { statusCode: HttpStatus.OK, records: [] as const },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Authentication required.',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.TOKEN.MISSING',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Access denied.',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Contact inquiry not found.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'PUBLIC.CONTACT.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Validation failed. Please check the highlighted fields.',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: SAMPLE_REQUEST_ID,
      validationErrors: [{ field: 'email', message: 'email must be an email' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'An unexpected internal error occurred.',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out.',
      data: null,
      error: 'TIMEOUT',
      errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
} as const;

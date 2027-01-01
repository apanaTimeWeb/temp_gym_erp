// RESPONSIBILITY: Implements the canonical 8-state mock scenario catalog for landing-booking (Gate 9 & Sec 20).
// FLOW: Unit tests & standalone harness -> LANDING_BOOKING_MOCK_SCENARIOS -> deterministic offline verification.

import { HttpStatus } from '@nestjs/common';

import {
  PublicBookingStatus,
  PublicBookingType,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

const SAMPLE_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440001';

/** Standard 8-state mock scenario catalog required for every autonomous sub-module (Gate 9). */
export const LANDING_BOOKING_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.CREATED,
    body: {
      success: true as const,
      message: 'Booking request submitted successfully.',
      data: null,
      requestId: SAMPLE_REQUEST_ID,
    },
    fixtureRecord: {
      id: '550e8400-e29b-41d4-a716-446655440010',
      name: 'Aarav Verma',
      email: 'aarav@example.com',
      phone: '9876543210',
      bookingDate: new Date('2026-12-28T10:30:00.000Z'),
      bookingType: PublicBookingType.TRIAL,
      status: PublicBookingStatus.NEW,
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
      message: 'Booking request not found.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'PUBLIC.BOOKING.NOT_FOUND',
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
      validationErrors: [{ field: 'phone', message: 'phone must be exactly 10 digits' }],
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

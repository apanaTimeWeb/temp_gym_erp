// RESPONSIBILITY: Declares typed custom exceptions for public-landing/landing-booking (Rules 6, 9, 64, 107).
// FLOW: Booking services/repositories -> throw typed HttpException -> ValidationExceptionFilter formats ApiFailure.

import { BadRequestException, HttpStatus, NotFoundException } from '@nestjs/common';

import {
  PUBLIC_LANDING_BOOKING_ERROR_CODES,
  PUBLIC_LANDING_BOOKING_I18N_KEYS,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

/** Thrown when a booking record ID cannot be located in MASTER_DB. */
export class PublicLandingBookingNotFoundException extends NotFoundException {
  constructor(bookingId: string) {
    super({
      message: `Booking "${bookingId}" was not found.`,
      error: 'NOT_FOUND',
      errorCode: PUBLIC_LANDING_BOOKING_ERROR_CODES.NOT_FOUND,
      messageKey: PUBLIC_LANDING_BOOKING_I18N_KEYS.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when a submitted booking date is malformed or outside acceptable range. */
export class PublicLandingBookingInvalidDateException extends BadRequestException {
  constructor() {
    super({
      message: 'Booking date must be a valid ISO-8601 datetime string.',
      error: 'VALIDATION_ERROR',
      errorCode: PUBLIC_LANDING_BOOKING_ERROR_CODES.INVALID_DATE,
      messageKey: PUBLIC_LANDING_BOOKING_I18N_KEYS.INVALID_DATE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

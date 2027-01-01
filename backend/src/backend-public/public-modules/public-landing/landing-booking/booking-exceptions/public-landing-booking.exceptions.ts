// RESPONSIBILITY: Declares typed custom exceptions for public-landing/landing-booking (Rules 6, 9, 64, 107).
// FLOW: Booking services/repositories -> throw typed HttpException -> ValidationExceptionFilter formats ApiFailure.

import { BadRequestException, HttpStatus, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PUBLIC_LANDING_BOOKING_ERROR_CODES,
  PUBLIC_LANDING_BOOKING_I18N_KEYS,
} from '@/backend-public/public-modules/public-landing/landing-booking/booking-constants/public-landing-booking.constants';

/** Thrown when a booking record ID cannot be located in MASTER_DB. */
export class PublicLandingBookingNotFoundException extends NotFoundException {
  constructor(bookingId: string) {
    super({
      message: `Booking "${bookingId}" was not found.`,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: PUBLIC_LANDING_BOOKING_ERROR_CODES.NOT_FOUND,
      messageKey: PUBLIC_LANDING_BOOKING_I18N_KEYS.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when a submitted booking date is malformed, non-existent, or in the past. */
export class PublicLandingBookingInvalidDateException extends BadRequestException {
  constructor(
    message = 'Booking date must be a valid current or future ISO-8601 datetime string.',
  ) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PUBLIC_LANDING_BOOKING_ERROR_CODES.INVALID_DATE,
      messageKey: PUBLIC_LANDING_BOOKING_I18N_KEYS.INVALID_DATE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when visitor name becomes empty after HTML/control-character sanitization. */
export class PublicLandingBookingInvalidNameException extends BadRequestException {
  constructor() {
    super({
      message: 'Visitor name must contain valid printable characters.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PUBLIC_LANDING_BOOKING_ERROR_CODES.INVALID_NAME,
      messageKey: PUBLIC_LANDING_BOOKING_I18N_KEYS.INVALID_NAME,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

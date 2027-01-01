// RESPONSIBILITY: Declares typed custom exceptions for public-landing/landing-contact (Rules 6, 9, 64, 107).
// FLOW: ReadRepository/Service -> throws typed HttpException -> ValidationExceptionFilter formats ApiFailure.

import { BadRequestException, HttpStatus, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PUBLIC_LANDING_CONTACT_ERROR_CODES,
  PUBLIC_LANDING_CONTACT_I18N_KEYS,
} from '@/backend-public/public-modules/public-landing/landing-contact/contact-constants/public-landing-contact.constants';

/** Thrown when a contact message UUID does not exist in MASTER_DB. */
export class PublicLandingContactNotFoundException extends NotFoundException {
  constructor(contactId: string) {
    super({
      message: `Contact inquiry "${contactId}" was not found.`,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: PUBLIC_LANDING_CONTACT_ERROR_CODES.NOT_FOUND,
      messageKey: PUBLIC_LANDING_CONTACT_I18N_KEYS.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when contact name or message becomes empty after HTML/control-char sanitization. */
export class PublicLandingContactInvalidContentException extends BadRequestException {
  constructor(field: 'name' | 'message') {
    super({
      message: `Contact ${field} must contain valid printable characters.`,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PUBLIC_LANDING_CONTACT_ERROR_CODES.INVALID_CONTENT,
      messageKey: PUBLIC_LANDING_CONTACT_I18N_KEYS.INVALID_CONTENT,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

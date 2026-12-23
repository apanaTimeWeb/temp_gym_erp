// RESPONSIBILITY: Owns domain-specific NestJS HTTP exceptions for billing-invoices-management using canonical categories (Rules 9, 64).
// FLOW: Domain/Repository/Service/Controller -> typed HttpException -> ValidationExceptionFilter -> ApiFailure.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_INVOICES_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';

/** Raised when an authenticated Superadmin actor is missing from request context. */
export class SuperadminInvoiceUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_INVOICES_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested invoice UUID does not exist or is soft-deleted. */
export class SuperadminInvoiceNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Invoice not found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_INVOICES_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when recording a manual payment against a missing or deleted gym UUID. */
export class SuperadminInvoiceGymNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Gym tenant not found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_INVOICES_ERROR_CODES.GYM_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised honestly when an invoice exists but has no generated PDF stored in private S3. */
export class SuperadminInvoicePdfNotAvailableException extends NotFoundException {
  constructor() {
    super({
      message: 'Invoice PDF is not available yet.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_INVOICES_ERROR_CODES.PDF_NOT_AVAILABLE,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised for malformed date bounds, unsupported precision, or invalid request semantics. */
export class SuperadminInvoiceInvalidPayloadException extends BadRequestException {
  constructor(
    message: string,
    errorCode: string = SUPERADMIN_INVOICES_ERROR_CODES.INVALID_PAYLOAD,
  ) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised on database uniqueness conflicts or concurrent state collisions. */
export class SuperadminInvoiceConflictException extends ConflictException {
  constructor(message: string) {
    super({
      message,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_INVOICES_ERROR_CODES.CONFLICT,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

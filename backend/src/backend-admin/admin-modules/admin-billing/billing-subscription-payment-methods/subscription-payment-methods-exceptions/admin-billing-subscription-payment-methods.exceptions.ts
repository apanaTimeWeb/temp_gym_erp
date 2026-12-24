// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for billing-subscription-payment-methods (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PAYMENT_METHODS_ERROR_CODES,
  PAYMENT_METHODS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-constants/admin-billing-subscription-payment-methods.constants';

const errPayload = (
  message: string,
  error: string,
  errorCode: string,
  statusCode: number,
): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class PaymentMethodsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_UNAUTHENTICATED,
        ERROR_CATEGORIES.UNAUTHORIZED,
        PAYMENT_METHODS_ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
      ),
    );
  }
}

export class PaymentMethodsInvalidIdException extends BadRequestException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_INVALID_ID,
        ERROR_CATEGORIES.VALIDATION_ERROR,
        PAYMENT_METHODS_ERROR_CODES.INVALID_ID,
        HttpStatus.BAD_REQUEST,
      ),
    );
  }
}

export class PaymentMethodsNotFoundException extends NotFoundException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_NOT_FOUND,
        ERROR_CATEGORIES.NOT_FOUND,
        PAYMENT_METHODS_ERROR_CODES.NOT_FOUND,
        HttpStatus.NOT_FOUND,
      ),
    );
  }
}

export class PaymentMethodsCannotRemoveDefaultException extends ConflictException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_CANNOT_REMOVE_DEFAULT,
        ERROR_CATEGORIES.CONFLICT,
        PAYMENT_METHODS_ERROR_CODES.CANNOT_REMOVE_DEFAULT,
        HttpStatus.CONFLICT,
      ),
    );
  }
}

export class PaymentMethodsDefaultConflictException extends ConflictException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_DEFAULT_CONFLICT,
        ERROR_CATEGORIES.CONFLICT,
        PAYMENT_METHODS_ERROR_CODES.DEFAULT_CONFLICT,
        HttpStatus.CONFLICT,
      ),
    );
  }
}

export class PaymentMethodsQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_QUERY_FAILED,
        ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        PAYMENT_METHODS_ERROR_CODES.QUERY_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );
  }
}

export class PaymentMethodsMutationFailedException extends InternalServerErrorException {
  constructor() {
    super(
      errPayload(
        PAYMENT_METHODS_MESSAGES.ERR_MUTATION_FAILED,
        ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        PAYMENT_METHODS_ERROR_CODES.MUTATION_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );
  }
}

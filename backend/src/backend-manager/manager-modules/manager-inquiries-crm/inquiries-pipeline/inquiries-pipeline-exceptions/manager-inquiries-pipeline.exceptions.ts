// RESPONSIBILITY: Defines typed domain HttpExceptions with stable errorCode + i18n keys for inquiries-pipeline (Rules 6, 9, 64, 107).
// FLOW: Services/Controllers -> throw custom exception -> ValidationExceptionFilter/ExceptionFilter -> ApiFailure envelope.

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
  INQUIRY_ERROR_CODES,
  INQUIRY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';

/** Raised when an endpoint is invoked without a verified authenticated actor context. */
export class InquiryUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_UNAUTHENTICATED,
      messageKey: 'errors.inquiries_pipeline.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: INQUIRY_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when a route inquiry identifier fails UUID validation. */
export class InquiryInvalidIdException extends BadRequestException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_INVALID_ID,
      messageKey: 'errors.inquiries_pipeline.invalidId',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: INQUIRY_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when startDate exceeds endDate or date range parameters are invalid. */
export class InquiryInvalidDateRangeException extends BadRequestException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_INVALID_DATE_RANGE,
      messageKey: 'errors.inquiries_pipeline.invalidDateRange',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: INQUIRY_ERROR_CODES.INVALID_DATE_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when lead conversion parameters violate domain invariants (e.g., paid > total). */
export class InquiryInvalidConversionException extends BadRequestException {
  constructor(message: string = INQUIRY_MESSAGES.ERR_INVALID_CONVERSION) {
    super({
      message,
      messageKey: 'errors.inquiries_pipeline.invalidConversion',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: INQUIRY_ERROR_CODES.INVALID_CONVERSION,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when the requested inquiry does not exist inside the caller's gymId + branchId scope. */
export class InquiryNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_NOT_FOUND,
      messageKey: 'errors.inquiries_pipeline.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: INQUIRY_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when the selected membership plan does not exist or is inactive in the caller's gym. */
export class InquiryPlanNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_PLAN_NOT_FOUND,
      messageKey: 'errors.inquiries_pipeline.planNotFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: INQUIRY_ERROR_CODES.PLAN_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when a plan has no valid positive price for the requested billing cycle (Rule 109 zero fallback). */
export class InquiryPlanPriceMissingException extends BadRequestException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_PLAN_PRICE_MISSING,
      messageKey: 'errors.inquiries_pipeline.planPriceMissing',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: INQUIRY_ERROR_CODES.PLAN_PRICE_MISSING,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when attempting to convert an inquiry already transitioned to CONVERTED. */
export class InquiryAlreadyConvertedException extends ConflictException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_ALREADY_CONVERTED,
      messageKey: 'errors.inquiries_pipeline.alreadyConverted',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: INQUIRY_ERROR_CODES.ALREADY_CONVERTED,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when member phone or email collides with an existing active member during lead conversion. */
export class InquiryMemberAlreadyExistsException extends ConflictException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_MEMBER_ALREADY_EXISTS,
      messageKey: 'errors.inquiries_pipeline.memberAlreadyExists',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: INQUIRY_ERROR_CODES.MEMBER_ALREADY_EXISTS,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when a read query fails unexpectedly (never masks DB failure as 0 or []). */
export class InquiryQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_QUERY_FAILED,
      messageKey: 'errors.inquiries_pipeline.queryFailed',
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: INQUIRY_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Raised when a transactional mutation fails unexpectedly (safe public message). */
export class InquiryMutationFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: INQUIRY_MESSAGES.ERR_MUTATION_FAILED,
      messageKey: 'errors.inquiries_pipeline.mutationFailed',
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: INQUIRY_ERROR_CODES.MUTATION_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

// RESPONSIBILITY: Typed HTTP exceptions with stable DATA_EXPORT.* error codes (Rules 28, 36, 48).
// FLOW: Orchestrator/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  DATA_EXPORT_ERROR_CODES,
  DATA_EXPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-data-export/data-export-requests/requests-constants/admin-data-export-requests.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class DataExportUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, DATA_EXPORT_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class DataExportInvalidIdException extends BadRequestException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, DATA_EXPORT_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class DataExportInvalidDatesException extends BadRequestException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_INVALID_DATES, ERROR_CATEGORIES.VALIDATION_ERROR, DATA_EXPORT_ERROR_CODES.INVALID_DATES, HttpStatus.BAD_REQUEST)); }
}
export class DataExportInvalidTypeException extends BadRequestException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_INVALID_TYPE, ERROR_CATEGORIES.VALIDATION_ERROR, DATA_EXPORT_ERROR_CODES.INVALID_TYPE, HttpStatus.BAD_REQUEST)); }
}
export class DataExportInvalidFormatException extends BadRequestException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_INVALID_FORMAT, ERROR_CATEGORIES.VALIDATION_ERROR, DATA_EXPORT_ERROR_CODES.INVALID_FORMAT, HttpStatus.BAD_REQUEST)); }
}
export class DataExportBranchNotFoundException extends NotFoundException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, DATA_EXPORT_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class DataExportMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(DATA_EXPORT_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, DATA_EXPORT_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}

// RESPONSIBILITY: Declares typed HTTP exceptions with stable machine-readable error codes for members-directory (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> canonical ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  MEMBERS_DIR_ERROR_CODES,
  MEMBERS_DIR_MESSAGES,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';

/** Raised when an authenticated actor context is missing on a protected endpoint. */
export class MembersDirUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: MEMBERS_DIR_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when `:id` route parameter is not a valid RFC UUID. */
export class MembersDirInvalidIdException extends BadRequestException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_INVALID_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: MEMBERS_DIR_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when `branchId` query filter is not a valid RFC UUID (or `'all'`). */
export class MembersDirInvalidBranchIdException extends BadRequestException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_INVALID_BRANCH_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: MEMBERS_DIR_ERROR_CODES.INVALID_BRANCH_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when `expiryFrom`/`expiryTo` are invalid civil dates or inverted (`from > to`). */
export class MembersDirInvalidExpiryRangeException extends BadRequestException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_INVALID_EXPIRY_RANGE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: MEMBERS_DIR_ERROR_CODES.INVALID_EXPIRY_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when a member is missing, soft-deleted, or belongs to a different gym (no existence oracle). */
export class MembersDirNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: MEMBERS_DIR_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when synchronous CSV export exceeds the bounded row safety ceiling. */
export class MembersDirExportLimitException extends BadRequestException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_EXPORT_LIMIT,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: MEMBERS_DIR_ERROR_CODES.EXPORT_LIMIT_EXCEEDED,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised on unexpected PostgreSQL or infra read failure without leaking raw exception/SQL text. */
export class MembersDirQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: MEMBERS_DIR_MESSAGES.ERR_QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: MEMBERS_DIR_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

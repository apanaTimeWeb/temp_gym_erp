// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for members-blacklist-management (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> ApiError envelope.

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
  BLACKLIST_ERROR_CODES,
  BLACKLIST_MESSAGES,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';

/** Raised when actor context is absent on a protected endpoint. */
export class BlacklistUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: BLACKLIST_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when path `:id` is not a valid RFC UUID. */
export class BlacklistInvalidIdException extends BadRequestException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_INVALID_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when `memberId` is not a valid RFC UUID. */
export class BlacklistInvalidMemberIdException extends BadRequestException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_INVALID_MEMBER_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.INVALID_MEMBER_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when a branch UUID filter is malformed. */
export class BlacklistInvalidBranchIdException extends BadRequestException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_INVALID_BRANCH_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.INVALID_BRANCH_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when `scope` and `assignedGyms` violate mutual exclusivity invariants. */
export class BlacklistInvalidScopeBranchesException extends BadRequestException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_INVALID_SCOPE_BRANCHES,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.INVALID_SCOPE_BRANCHES,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when blacklist reason falls below minimum length after sanitization. */
export class BlacklistInvalidReasonException extends BadRequestException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_INVALID_REASON,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.INVALID_REASON,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when a blacklist entry is missing, deleted, or belongs to another gym. */
export class BlacklistNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: BLACKLIST_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when target member does not exist in caller's verified gym. */
export class BlacklistMemberNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_MEMBER_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: BLACKLIST_ERROR_CODES.MEMBER_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when one or more assigned branches do not exist in caller's verified gym. */
export class BlacklistBranchNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_BRANCH_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: BLACKLIST_ERROR_CODES.BRANCH_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when a member already holds an active blacklist record in this gym. */
export class BlacklistAlreadyExistsException extends ConflictException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_ALREADY_BLACKLISTED,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: BLACKLIST_ERROR_CODES.ALREADY_BLACKLISTED,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised on unexpected read failure without leaking SQL or raw error messages. */
export class BlacklistQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Raised on unexpected write failure without leaking SQL or raw error messages. */
export class BlacklistMutationFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: BLACKLIST_MESSAGES.ERR_MUTATION_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: BLACKLIST_ERROR_CODES.MUTATION_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

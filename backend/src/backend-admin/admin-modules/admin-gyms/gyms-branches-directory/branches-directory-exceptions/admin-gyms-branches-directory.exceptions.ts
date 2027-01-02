// RESPONSIBILITY: Declares custom typed HTTP exceptions for gyms-branches-directory with structured errorCode & i18n keys (Rules 6, 9, 64, 107).
// FLOW: Controller / Service / Repository -> throws typed exception -> global exception filter -> ApiFailure.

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
  BRANCH_DIRECTORY_ERROR_CODES,
  BRANCH_DIRECTORY_I18N_KEYS,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

/**
 * Thrown when an authenticated actor context is missing from AsyncLocalStorage on a protected branch route.
 */
export class AdminGymsBranchesDirectoryUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required to access gym branches.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/**
 * Thrown when a requested branch does not exist or belongs to another tenant (prevents cross-tenant enumeration, Rule 0G).
 */
export class AdminGymsBranchesDirectoryNotFoundException extends NotFoundException {
  constructor(branchId: string) {
    super({
      message: `Branch ${branchId} was not found.`,
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/**
 * Thrown when the `:branchId` route segment is not a valid UUID identifier.
 */
export class AdminGymsBranchesDirectoryInvalidBranchIdException extends BadRequestException {
  constructor() {
    super({
      message: 'Branch identifier must be a valid UUID.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.INVALID_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/**
 * Thrown when `range=custom` omits `startDate`/`endDate`, passes an invalid calendar date, or inverts the range.
 */
export class AdminGymsBranchesDirectoryInvalidDateRangeException extends BadRequestException {
  constructor(reason: string) {
    super({
      message: reason,
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.INVALID_DATE_RANGE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.INVALID_DATE_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when openingTime and closingTime are identical or invalid. */
export class AdminGymsBranchesDirectoryInvalidTimeRangeException extends BadRequestException {
  constructor() {
    super({
      message: 'Opening time and closing time cannot be identical.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.INVALID_TIME_RANGE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.INVALID_TIME_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when an unknown IANA timezone identifier is supplied. */
export class AdminGymsBranchesDirectoryInvalidTimezoneException extends BadRequestException {
  constructor(timezone: string) {
    super({
      message: `Invalid IANA timezone identifier "${timezone}".`,
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.INVALID_TIMEZONE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.INVALID_TIMEZONE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when a branch update supplies zero mutable fields. */
export class AdminGymsBranchesDirectoryEmptyUpdateException extends BadRequestException {
  constructor() {
    super({
      message: 'At least one mutable branch field must be provided.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.EMPTY_UPDATE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.EMPTY_UPDATE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when creating or updating a branch with a code already active in the tenant. */
export class AdminGymsBranchesDirectoryDuplicateCodeException extends ConflictException {
  constructor(code: string) {
    super({
      message: `A branch with code "${code}" already exists in this gym.`,
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.DUPLICATE_CODE,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.DUPLICATE_CODE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when creating or reactivating a branch would exceed the active SaaS plan branch_limit. */
export class AdminGymsBranchesDirectoryQuotaExceededException extends ConflictException {
  constructor(activeCount: number, limit: number) {
    super({
      message: `Branch limit reached (${activeCount}/${limit} active branches allowed on your current plan). Upgrade your plan to add or reactivate a branch.`,
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.QUOTA_EXCEEDED,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.QUOTA_EXCEEDED,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when attempting to deactivate the final active branch in a gym. */
export class AdminGymsBranchesDirectoryLastActiveException extends ConflictException {
  constructor() {
    super({
      message: 'Cannot deactivate the last active branch of the gym.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.LAST_ACTIVE_BRANCH,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.LAST_ACTIVE_BRANCH,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when a branch is already in the requested operational status. */
export class AdminGymsBranchesDirectoryInvalidStatusTransitionException extends ConflictException {
  constructor(status: string) {
    super({
      message: `Branch is already ${status}.`,
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.INVALID_STATUS_TRANSITION,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.INVALID_STATUS_TRANSITION,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/**
 * Thrown when an unexpected database failure occurs while loading branch directory aggregates.
 */
export class AdminGymsBranchesDirectoryQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Failed to load branch directory data.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Thrown when an unexpected database failure occurs while mutating branch records. */
export class AdminGymsBranchesDirectoryMutationFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Failed to save branch changes.',
      messageKey: BRANCH_DIRECTORY_I18N_KEYS.MUTATION_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: BRANCH_DIRECTORY_ERROR_CODES.MUTATION_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

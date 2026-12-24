// RESPONSIBILITY: Declares custom typed HTTP exceptions for gyms-branches-directory with structured errorCode & i18n keys (Rules 6, 9, 64, 107).
// FLOW: Controller / Service / Repository -> throws typed exception -> global exception filter -> ApiFailure.

import {
  BadRequestException,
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

// RESPONSIBILITY: Typed HTTP exceptions for manager staff-directory (Rules 5, 6, 11, 107).
// FLOW: Controllers/Services -> throw StaffDir*Exception -> ApiFailure envelope.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { STAFF_DIR_ERROR_CODES } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';

function makeEx(status: HttpStatus, error: string, errorCode: string, message: string, i18nKey: string): HttpException {
  return new HttpException({ message, error, errorCode, i18nKey, statusCode: status }, status);
}

export class StaffDirUnauthenticatedException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED, STAFF_DIR_ERROR_CODES.UNAUTHENTICATED, 'Authentication is required.', 'errors.unauthenticated').getResponse(), HttpStatus.UNAUTHORIZED);
  }
}

export class StaffDirInvalidIdException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DIR_ERROR_CODES.INVALID_ID, 'Invalid staff ID.', 'errors.invalidId').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StaffDirInvalidMonthException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DIR_ERROR_CODES.INVALID_MONTH, 'Month must be a valid YYYY-MM value.', 'errors.invalidMonth').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StaffDirInvalidPhoneException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DIR_ERROR_CODES.INVALID_PHONE, 'Phone number must contain 7 to 20 digits.', 'errors.invalidPhone').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StaffDirEmptyUpdateException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DIR_ERROR_CODES.EMPTY_UPDATE, 'At least one field must be provided to update a staff member.', 'errors.emptyUpdate').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class StaffDirNotFoundException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, STAFF_DIR_ERROR_CODES.NOT_FOUND, 'Staff member was not found in this branch.', 'errors.notFound').getResponse(), HttpStatus.NOT_FOUND);
  }
}

export class StaffDirDuplicateEmailException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, STAFF_DIR_ERROR_CODES.DUPLICATE_EMAIL, 'A staff member with this email already exists in this gym.', 'errors.duplicateEmail').getResponse(), HttpStatus.CONFLICT);
  }
}

export class StaffDirOperationFailedException extends HttpException {
  constructor() {
    super(makeEx(HttpStatus.INTERNAL_SERVER_ERROR, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, STAFF_DIR_ERROR_CODES.OPERATION_FAILED, 'Unable to process staff directory request right now.', 'errors.operationFailed').getResponse(), HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

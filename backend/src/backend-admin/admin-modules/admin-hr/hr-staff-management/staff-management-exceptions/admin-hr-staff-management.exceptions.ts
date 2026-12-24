// RESPONSIBILITY: Defines typed HttpException subclasses using HttpStatus enum and 3-part error codes (Rules 28, 64, 94).
// FLOW: Controllers/Services -> typed exceptions -> GlobalExceptionFilter -> canonical ApiFailure envelope.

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
  HR_STAFF_ERROR_CODES,
  HR_STAFF_I18N_KEYS,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';

export class HrStaffUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required to manage staff records.',
      messageKey: HR_STAFF_I18N_KEYS.UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: HR_STAFF_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

export class HrStaffInvalidIdException extends BadRequestException {
  constructor() {
    super({
      message: 'Staff identifier must be a valid UUID.',
      messageKey: HR_STAFF_I18N_KEYS.INVALID_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: HR_STAFF_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [{ field: 'id', message: 'Staff ID must be a valid UUID.' }],
    });
  }
}

export class HrStaffNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Staff member was not found for this gym.',
      messageKey: HR_STAFF_I18N_KEYS.NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: HR_STAFF_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

export class HrStaffBranchNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'One or more assigned branches were not found for this gym.',
      messageKey: HR_STAFF_I18N_KEYS.BRANCH_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: HR_STAFF_ERROR_CODES.BRANCH_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

export class HrStaffDuplicateEmailException extends ConflictException {
  constructor() {
    super({
      message: 'An active staff member with this email already exists in this gym.',
      messageKey: HR_STAFF_I18N_KEYS.DUPLICATE_EMAIL,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: HR_STAFF_ERROR_CODES.DUPLICATE_EMAIL,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

export class HrStaffDuplicateCodeException extends ConflictException {
  constructor() {
    super({
      message: 'An active staff member with this employee code already exists.',
      messageKey: HR_STAFF_I18N_KEYS.DUPLICATE_EMPLOYEE_CODE,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: HR_STAFF_ERROR_CODES.DUPLICATE_EMPLOYEE_CODE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

export class HrStaffInvalidJoinDateException extends BadRequestException {
  constructor() {
    super({
      message: 'Join or termination date must be a valid ISO calendar date.',
      messageKey: HR_STAFF_I18N_KEYS.INVALID_JOIN_DATE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: HR_STAFF_ERROR_CODES.INVALID_JOIN_DATE,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [{ field: 'joinDate', message: 'Invalid calendar date.' }],
    });
  }
}

export class HrStaffFinanceFieldForbiddenException extends BadRequestException {
  constructor() {
    super({
      message: 'Finance-owned balances cannot be modified from HR staff endpoints.',
      messageKey: HR_STAFF_I18N_KEYS.FINANCE_FIELD_FORBIDDEN,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: HR_STAFF_ERROR_CODES.FINANCE_FIELD_FORBIDDEN,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

export class HrStaffQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to load staff directory at this time.',
      messageKey: HR_STAFF_I18N_KEYS.QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: HR_STAFF_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

export class HrStaffMutationFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to save staff changes at this time.',
      messageKey: HR_STAFF_I18N_KEYS.MUTATION_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: HR_STAFF_ERROR_CODES.MUTATION_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

// RESPONSIBILITY: Typed HTTP exceptions for manager members-directory (Rules 5, 6, 11, 107).
// FLOW: Controllers/Services/Repos -> throw MembersDirectory*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_MEMBERS_ERROR_CODES } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';

/** Thrown when request lacks authenticated actor context. */
export class MembersDirectoryUnauthenticatedException extends HttpException {
  constructor() {
    super({ message: 'Authentication is required.', error: ERROR_CATEGORIES.UNAUTHORIZED, errorCode: MANAGER_MEMBERS_ERROR_CODES.UNAUTHENTICATED, i18nKey: 'errors.unauthenticated', statusCode: HttpStatus.UNAUTHORIZED }, HttpStatus.UNAUTHORIZED);
  }
}

/** Thrown when member UUID is absent in caller gym+branch scope. */
export class MembersDirectoryNotFoundException extends HttpException {
  constructor() {
    super({ message: 'Member was not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: MANAGER_MEMBERS_ERROR_CODES.NOT_FOUND, i18nKey: 'errors.memberNotFound', statusCode: HttpStatus.NOT_FOUND }, HttpStatus.NOT_FOUND);
  }
}

/** Thrown when referenced membership_plans UUID does not exist in caller gym. */
export class MembersDirectoryPlanNotFoundException extends HttpException {
  constructor() {
    super({ message: 'Selected membership plan was not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: MANAGER_MEMBERS_ERROR_CODES.PLAN_NOT_FOUND, i18nKey: 'errors.planNotFound', statusCode: HttpStatus.NOT_FOUND }, HttpStatus.NOT_FOUND);
  }
}

/** Thrown when referenced diet_plans UUID does not exist in caller gym. */
export class MembersDirectoryDietNotFoundException extends HttpException {
  constructor() {
    super({ message: 'Selected diet plan was not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: MANAGER_MEMBERS_ERROR_CODES.DIET_NOT_FOUND, i18nKey: 'errors.dietNotFound', statusCode: HttpStatus.NOT_FOUND }, HttpStatus.NOT_FOUND);
  }
}

/** Thrown when referenced workout_plans UUID does not exist in caller gym. */
export class MembersDirectoryWorkoutNotFoundException extends HttpException {
  constructor() {
    super({ message: 'Selected workout plan was not found.', error: ERROR_CATEGORIES.NOT_FOUND, errorCode: MANAGER_MEMBERS_ERROR_CODES.WORKOUT_NOT_FOUND, i18nKey: 'errors.workoutNotFound', statusCode: HttpStatus.NOT_FOUND }, HttpStatus.NOT_FOUND);
  }
}

/** Thrown on duplicate active phone, email, or member_code (PG 23505). */
export class MembersDirectoryDuplicateException extends HttpException {
  constructor() {
    super({ message: 'A member with this phone, email, or code already exists.', error: ERROR_CATEGORIES.CONFLICT, errorCode: MANAGER_MEMBERS_ERROR_CODES.DUPLICATE_MEMBER, i18nKey: 'errors.duplicateMember', statusCode: HttpStatus.CONFLICT }, HttpStatus.CONFLICT);
  }
}

/** Thrown when expiryFrom > expiryTo. */
export class MembersDirectoryInvalidDateRangeException extends HttpException {
  constructor() {
    super({ message: 'expiryFrom must not be after expiryTo.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: MANAGER_MEMBERS_ERROR_CODES.INVALID_DATE_RANGE, i18nKey: 'errors.invalidDateRange', statusCode: HttpStatus.BAD_REQUEST }, HttpStatus.BAD_REQUEST);
  }
}

/** Thrown when PATCH supplies zero mutable fields. */
export class MembersDirectoryEmptyUpdateException extends HttpException {
  constructor() {
    super({ message: 'Provide at least one field to update.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: MANAGER_MEMBERS_ERROR_CODES.EMPTY_UPDATE, i18nKey: 'errors.emptyUpdate', statusCode: HttpStatus.BAD_REQUEST }, HttpStatus.BAD_REQUEST);
  }
}

/** Thrown on DB CHECK constraint violations (PG 23514). */
export class MembersDirectoryConstraintException extends HttpException {
  constructor() {
    super({ message: 'Member data violated a database constraint.', error: ERROR_CATEGORIES.VALIDATION_ERROR, errorCode: MANAGER_MEMBERS_ERROR_CODES.CONSTRAINT_VIOLATION, i18nKey: 'errors.constraintViolation', statusCode: HttpStatus.BAD_REQUEST }, HttpStatus.BAD_REQUEST);
  }
}

/** Thrown on unexpected DB failure (never fakes empty/zero). */
export class MembersDirectoryQueryFailedException extends HttpException {
  constructor() {
    super({ message: 'Unable to load member data right now.', error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, errorCode: MANAGER_MEMBERS_ERROR_CODES.QUERY_FAILED, i18nKey: 'errors.queryFailed', statusCode: HttpStatus.INTERNAL_SERVER_ERROR }, HttpStatus.INTERNAL_SERVER_ERROR);
  }
}

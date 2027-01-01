// RESPONSIBILITY: Declares custom typed HTTP exceptions for trainer personal profile with i18n keys and structured errorCodes (Rules 6, 9, 64, 107).
// FLOW: Services / Controllers / Repositories -> throw custom exception -> Validation/Global filter -> ApiFailure.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_PERSONAL_PROFILE_ERROR_CODES,
  TRAINER_PERSONAL_PROFILE_I18N_KEYS,
} from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';

/** Raised when request reaches a protected profile handler without verified actor context. */
export class TrainerAccountPersonalProfileUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication is required to access your trainer profile.',
      messageKey: TRAINER_PERSONAL_PROFILE_I18N_KEYS.ERR_UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when no active trainer staff profile exists for the verified JWT user inside the active gym. */
export class TrainerAccountPersonalProfileNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Trainer profile not found for the authenticated account.',
      messageKey: TRAINER_PERSONAL_PROFILE_I18N_KEYS.ERR_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when sanitized phone number falls outside staff.phone varchar(20) or minimum digit bounds. */
export class TrainerAccountPersonalProfileInvalidPhoneException extends BadRequestException {
  constructor() {
    super({
      message: 'Phone number must contain between 7 digits and 20 stored characters.',
      messageKey: TRAINER_PERSONAL_PROFILE_I18N_KEYS.ERR_INVALID_PHONE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.INVALID_PHONE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when an IFSC code contains invalid characters or length. */
export class TrainerAccountPersonalProfileInvalidIfscException extends BadRequestException {
  constructor() {
    super({
      message: 'IFSC code must contain 4 to 20 alphanumeric characters.',
      messageKey: TRAINER_PERSONAL_PROFILE_I18N_KEYS.ERR_INVALID_IFSC,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.INVALID_IFSC,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when an unexpected persistence error occurs without leaking SQL or internal messages. */
export class TrainerAccountPersonalProfilePersistenceException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to save trainer profile changes right now.',
      messageKey: TRAINER_PERSONAL_PROFILE_I18N_KEYS.ERR_PERSISTENCE_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: TRAINER_PERSONAL_PROFILE_ERROR_CODES.PERSISTENCE_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw Compose*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { COMPOSE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class ComposeDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class ComposeUnauthenticatedException extends ComposeDomainException {
  constructor() {
    super(
      COMPOSE_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access campaign compose.',
      HttpStatus.UNAUTHORIZED,
      'errors.comm_compose.unauthenticated',
    );
  }
}

export class ComposeInvalidSegmentException extends ComposeDomainException {
  constructor() {
    super(
      COMPOSE_ERROR_CODES.INVALID_SEGMENT,
      'Requested audience segment is not supported.',
      HttpStatus.BAD_REQUEST,
      'errors.comm_compose.invalid_segment',
    );
  }
}

export class ComposeSubjectRequiredException extends ComposeDomainException {
  constructor() {
    super(
      COMPOSE_ERROR_CODES.SUBJECT_REQUIRED,
      'Email subject is required when sending an email campaign.',
      HttpStatus.BAD_REQUEST,
      'errors.comm_compose.subject_required',
    );
  }
}

export class ComposeInvalidRecipientCountException extends ComposeDomainException {
  constructor() {
    super(
      COMPOSE_ERROR_CODES.INVALID_RECIPIENT_COUNT,
      'Custom recipient count cannot exceed total branch members.',
      HttpStatus.BAD_REQUEST,
      'errors.comm_compose.invalid_recipient_count',
    );
  }
}

export class ComposeQueryFailedException extends ComposeDomainException {
  constructor() {
    super(
      COMPOSE_ERROR_CODES.QUERY_FAILED,
      'Unable to load segment recipients right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.comm_compose.query_failed',
    );
  }
}

export class ComposeMutationFailedException extends ComposeDomainException {
  constructor() {
    super(
      COMPOSE_ERROR_CODES.MUTATION_FAILED,
      'Unable to queue campaign right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.comm_compose.mutation_failed',
    );
  }
}

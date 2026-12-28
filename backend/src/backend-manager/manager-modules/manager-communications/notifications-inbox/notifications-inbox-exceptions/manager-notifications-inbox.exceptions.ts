// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw NotifsInbox*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { NOTIFS_INBOX_ERROR_CODES } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class NotifsInboxDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class NotifsInboxUnauthenticatedException extends NotifsInboxDomainException {
  constructor() {
    super(
      NOTIFS_INBOX_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access notifications.',
      HttpStatus.UNAUTHORIZED,
      'errors.notifs_inbox.unauthenticated',
    );
  }
}

export class NotifsInboxInvalidIdException extends NotifsInboxDomainException {
  constructor() {
    super(
      NOTIFS_INBOX_ERROR_CODES.INVALID_ID,
      'Provided notification identifier is not a valid UUID.',
      HttpStatus.BAD_REQUEST,
      'errors.notifs_inbox.invalid_id',
    );
  }
}

export class NotifsInboxNotFoundException extends NotifsInboxDomainException {
  constructor() {
    super(
      NOTIFS_INBOX_ERROR_CODES.NOT_FOUND,
      'The requested notification was not found.',
      HttpStatus.NOT_FOUND,
      'errors.notifs_inbox.not_found',
    );
  }
}

export class NotifsInboxQueryFailedException extends NotifsInboxDomainException {
  constructor() {
    super(
      NOTIFS_INBOX_ERROR_CODES.QUERY_FAILED,
      'Unable to load notifications right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.notifs_inbox.query_failed',
    );
  }
}

export class NotifsInboxMutationFailedException extends NotifsInboxDomainException {
  constructor() {
    super(
      NOTIFS_INBOX_ERROR_CODES.MUTATION_FAILED,
      'Unable to update notification right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.notifs_inbox.mutation_failed',
    );
  }
}

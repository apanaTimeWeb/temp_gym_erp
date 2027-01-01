// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw History*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { HISTORY_ERROR_CODES } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class HistoryDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class HistoryUnauthenticatedException extends HistoryDomainException {
  constructor() {
    super(
      HISTORY_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access communication history.',
      HttpStatus.UNAUTHORIZED,
      'errors.comm_history.unauthenticated',
    );
  }
}

export class HistoryQueryFailedException extends HistoryDomainException {
  constructor() {
    super(
      HISTORY_ERROR_CODES.QUERY_FAILED,
      'Unable to load communication history right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.comm_history.query_failed',
    );
  }
}

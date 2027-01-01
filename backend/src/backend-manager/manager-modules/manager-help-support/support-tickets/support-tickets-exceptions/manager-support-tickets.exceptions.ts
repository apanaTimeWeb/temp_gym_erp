// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw SupportTicket*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { SUPPORT_TICKET_ERROR_CODES } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-constants/manager-support-tickets.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class SupportTicketDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class SupportTicketUnauthenticatedException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access support tickets.',
      HttpStatus.UNAUTHORIZED,
      'errors.support_tickets.unauthenticated',
    );
  }
}

export class SupportTicketInvalidIdException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.INVALID_ID,
      'Provided support ticket identifier is not a valid UUID.',
      HttpStatus.BAD_REQUEST,
      'errors.support_tickets.invalid_id',
    );
  }
}

export class SupportTicketInvalidPayloadException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.INVALID_PAYLOAD,
      'At least one valid field is required to update the support ticket.',
      HttpStatus.BAD_REQUEST,
      'errors.support_tickets.invalid_payload',
    );
  }
}

export class SupportTicketNotFoundException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.NOT_FOUND,
      'The requested support ticket was not found.',
      HttpStatus.NOT_FOUND,
      'errors.support_tickets.not_found',
    );
  }
}

export class SupportTicketClosedException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.CLOSED,
      'This support ticket is closed and can no longer be modified or replied to.',
      HttpStatus.CONFLICT,
      'errors.support_tickets.closed',
    );
  }
}

export class SupportTicketMessageLimitException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.MESSAGE_LIMIT_REACHED,
      'Maximum message thread limit reached for this ticket.',
      HttpStatus.CONFLICT,
      'errors.support_tickets.message_limit_reached',
    );
  }
}

export class SupportTicketQueryFailedException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.QUERY_FAILED,
      'Unable to load support tickets right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.support_tickets.query_failed',
    );
  }
}

export class SupportTicketMutationFailedException extends SupportTicketDomainException {
  constructor() {
    super(
      SUPPORT_TICKET_ERROR_CODES.MUTATION_FAILED,
      'Unable to save support ticket changes right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.support_tickets.mutation_failed',
    );
  }
}

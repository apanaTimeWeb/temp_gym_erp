// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for support tickets (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, NotFoundException, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_SUPPORT_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets-management/tickets-management-constants/superadmin-support-tickets.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminSupportUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.support_tickets.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_SUPPORT_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested ticket UUID does not exist or is soft-deleted. */
export class SuperadminSupportTicketNotFoundException extends NotFoundException {
  constructor(ticketId: string) {
    super({
      message: `Support ticket "${ticketId}" was not found.`,
      messageKey: 'errors.support_tickets.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_SUPPORT_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when requested assignee email or UUID does not match an active platform user. */
export class SuperadminSupportAssigneeNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Requested assignee was not found among active team users.',
      messageKey: 'errors.support_tickets.assigneeNotFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_SUPPORT_ERROR_CODES.ASSIGNEE_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

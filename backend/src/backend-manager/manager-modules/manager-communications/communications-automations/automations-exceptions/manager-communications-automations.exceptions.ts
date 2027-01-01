// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw CommAutomation*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { AUTOMATION_ERROR_CODES } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-constants/manager-communications-automations.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class CommAutomationDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class CommAutomationUnauthenticatedException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access communication automations.',
      HttpStatus.UNAUTHORIZED,
      'errors.comm_automations.unauthenticated',
    );
  }
}

export class CommAutomationInvalidIdException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.INVALID_ID,
      'Provided automation identifier is not a valid UUID.',
      HttpStatus.BAD_REQUEST,
      'errors.comm_automations.invalid_id',
    );
  }
}

export class CommAutomationEmptyUpdateException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.EMPTY_UPDATE,
      'At least one field must be provided to update an automation rule.',
      HttpStatus.BAD_REQUEST,
      'errors.comm_automations.empty_update',
    );
  }
}

export class CommAutomationNotFoundException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.NOT_FOUND,
      'The requested automation rule was not found.',
      HttpStatus.NOT_FOUND,
      'errors.comm_automations.not_found',
    );
  }
}

export class CommAutomationTemplateNotFoundException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.TEMPLATE_NOT_FOUND,
      'The referenced campaign template does not exist in this branch or gym.',
      HttpStatus.NOT_FOUND,
      'errors.comm_automations.template_not_found',
    );
  }
}

export class CommAutomationDuplicateTriggerException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.DUPLICATE_TRIGGER,
      'An active automation rule for this trigger type already exists in this branch.',
      HttpStatus.CONFLICT,
      'errors.comm_automations.duplicate_trigger',
    );
  }
}

export class CommAutomationQueryFailedException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.QUERY_FAILED,
      'Unable to load communication automations right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.comm_automations.query_failed',
    );
  }
}

export class CommAutomationMutationFailedException extends CommAutomationDomainException {
  constructor() {
    super(
      AUTOMATION_ERROR_CODES.MUTATION_FAILED,
      'Unable to save communication automation changes right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.comm_automations.mutation_failed',
    );
  }
}

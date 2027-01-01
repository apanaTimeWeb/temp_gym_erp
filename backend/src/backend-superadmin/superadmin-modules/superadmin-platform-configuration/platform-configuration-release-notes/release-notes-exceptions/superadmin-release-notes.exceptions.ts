// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for release-notes (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_RELEASE_NOTES_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminReleaseNoteUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.release_notes.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_RELEASE_NOTES_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when a requested release note UUID does not exist or is soft-deleted. */
export class SuperadminReleaseNoteNotFoundException extends NotFoundException {
  constructor(noteId: string) {
    super({
      message: `Release note "${noteId}" was not found.`,
      messageKey: 'errors.release_notes.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_RELEASE_NOTES_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when an active release note already uses the requested version tag. */
export class SuperadminReleaseNoteDuplicateVersionException extends ConflictException {
  constructor(version: string) {
    super({
      message: `Release note version "${version}" already exists.`,
      messageKey: 'errors.release_notes.duplicateVersion',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_RELEASE_NOTES_ERROR_CODES.DUPLICATE_VERSION,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when create/update payload is empty or contains blank/whitespace-only required fields. */
export class SuperadminReleaseNoteInvalidPayloadException extends BadRequestException {
  constructor(message = 'Provide non-empty release note fields.') {
    super({
      message,
      messageKey: 'errors.release_notes.invalidPayload',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_RELEASE_NOTES_ERROR_CODES.INVALID_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

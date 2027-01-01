// RESPONSIBILITY: Typed HTTP exceptions with stable ANNOUNCEMENTS.* error codes (Rules 28, 36, 48).
// FLOW: Services/Controllers -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  ANNOUNCEMENTS_ERROR_CODES,
  ANNOUNCEMENTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-constants/admin-communication-notices-and-announcements.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class AnnouncementsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, ANNOUNCEMENTS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class AnnouncementsInvalidIdException extends BadRequestException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, ANNOUNCEMENTS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class AnnouncementsInvalidContentException extends BadRequestException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_INVALID_CONTENT, ERROR_CATEGORIES.VALIDATION_ERROR, ANNOUNCEMENTS_ERROR_CODES.INVALID_CONTENT, HttpStatus.BAD_REQUEST)); }
}
export class AnnouncementsInvalidAudienceException extends BadRequestException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_INVALID_AUDIENCE, ERROR_CATEGORIES.VALIDATION_ERROR, ANNOUNCEMENTS_ERROR_CODES.INVALID_AUDIENCE, HttpStatus.BAD_REQUEST)); }
}
export class AnnouncementsInvalidDatesException extends BadRequestException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_INVALID_DATES, ERROR_CATEGORIES.VALIDATION_ERROR, ANNOUNCEMENTS_ERROR_CODES.INVALID_DATES, HttpStatus.BAD_REQUEST)); }
}
export class AnnouncementsBranchNotFoundException extends NotFoundException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ANNOUNCEMENTS_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class AnnouncementsNotFoundException extends NotFoundException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ANNOUNCEMENTS_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class AnnouncementsQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, ANNOUNCEMENTS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class AnnouncementsMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(ANNOUNCEMENTS_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, ANNOUNCEMENTS_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}

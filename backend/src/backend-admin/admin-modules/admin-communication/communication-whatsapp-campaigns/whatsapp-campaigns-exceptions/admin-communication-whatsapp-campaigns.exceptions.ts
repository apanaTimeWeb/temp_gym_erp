// RESPONSIBILITY: Typed HTTP exceptions with stable CAMPAIGNS.* error codes (Rules 28, 36, 48).
// FLOW: QueryService/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  CAMPAIGNS_ERROR_CODES,
  CAMPAIGNS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class CampaignsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(CAMPAIGNS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, CAMPAIGNS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class CampaignsInvalidIdException extends BadRequestException {
  constructor() { super(err(CAMPAIGNS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, CAMPAIGNS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class CampaignsInvalidAudienceException extends BadRequestException {
  constructor() { super(err(CAMPAIGNS_MESSAGES.ERR_INVALID_AUDIENCE, ERROR_CATEGORIES.VALIDATION_ERROR, CAMPAIGNS_ERROR_CODES.INVALID_AUDIENCE, HttpStatus.BAD_REQUEST)); }
}
export class CampaignsBranchNotFoundException extends NotFoundException {
  constructor() { super(err(CAMPAIGNS_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, CAMPAIGNS_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class CampaignsQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(CAMPAIGNS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, CAMPAIGNS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}

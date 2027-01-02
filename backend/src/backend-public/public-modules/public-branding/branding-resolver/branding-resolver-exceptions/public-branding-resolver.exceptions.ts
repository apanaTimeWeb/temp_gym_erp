// RESPONSIBILITY: Declares typed exception stub for public-branding/branding-resolver (Rule 6 & structure completeness).
// FLOW: Reserved for unexpected invalid branding config errors; lookup misses safely return default platform branding.

import { BadRequestException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

/** Thrown only when explicitly rejecting malformed branding inputs in future admin/strict paths. */
export class PublicBrandingInvalidHostException extends BadRequestException {
  constructor() {
    super({
      message: 'Hostname format is invalid.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: 'PUBLIC.BRANDING.INVALID_HOST',
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

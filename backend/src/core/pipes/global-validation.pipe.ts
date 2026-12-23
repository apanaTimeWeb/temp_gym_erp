// RESPONSIBILITY: Configures global ValidationPipe with strict mass-assignment defense and dot-notation field errors (Rules 37 & 98).
// FLOW: Raw HTTP payload -> GlobalValidationPipe -> BadRequestException with ValidationErrorItem[] -> ValidationExceptionFilter.

import { BadRequestException, HttpStatus, ValidationPipe } from '@nestjs/common';

import type { ValidationError } from 'class-validator';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import type { ValidationErrorItem } from '@/core/types/api-response.types';

/**
 * Flattens nested class-validator ValidationError trees into dot-notation field error entries (Rule 98).
 *
 * @param errors - Tree of ValidationError objects emitted by class-validator.
 * @param parentPath - Dot-prefixed ancestor property path for recursive descent.
 * @returns Flat list of { field, message } entries suitable for inline UI error mapping.
 */
function flattenValidationErrors(
  errors: ValidationError[],
  parentPath = '',
): ValidationErrorItem[] {
  const items: ValidationErrorItem[] = [];

  for (const err of errors) {
    const field = parentPath ? `${parentPath}.${err.property}` : err.property;
    if (err.constraints) {
      const firstMessage = Object.values(err.constraints)[0] ?? 'Invalid value.';
      items.push({ field, message: firstMessage });
    }
    if (Array.isArray(err.children) && err.children.length > 0) {
      items.push(...flattenValidationErrors(err.children, field));
    }
  }

  return items;
}

/**
 * Creates the canonical global NestJS ValidationPipe enforcing Rule 37 & Rule 98.
 * - whitelist: true strips unknown properties (prevents mass assignment).
 * - forbidNonWhitelisted: true rejects unrecognized properties explicitly.
 * - transform: true coerces primitives matching DTO @Type decorators.
 */
export function createGlobalValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: false },
    exceptionFactory: (errors: ValidationError[]): BadRequestException => {
      const validationErrors = flattenValidationErrors(errors);
      return new BadRequestException({
        message: 'Validation failed. Please check the highlighted fields.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
        statusCode: HttpStatus.BAD_REQUEST,
        validationErrors,
      });
    },
  });
}

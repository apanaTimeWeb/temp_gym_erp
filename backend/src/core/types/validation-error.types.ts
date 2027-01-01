// RESPONSIBILITY: Narrows ApiFailure for canonical HTTP 400 DTO validation failures (Rule 98).
// FLOW: GlobalValidationPipe -> ValidationExceptionFilter -> ValidationErrorResponse wire payload.

import type { ApiFailure, ValidationErrorItem } from '@/core/types/api-response.types';

/**
 * Strictly typed validation failure envelope returned on HTTP 400 responses.
 * Always carries a non-empty or explicit validationErrors array keyed by DTO field path.
 */
export interface ValidationErrorResponse extends ApiFailure {
  validationErrors: ValidationErrorItem[];
}

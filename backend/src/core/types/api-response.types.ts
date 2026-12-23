// RESPONSIBILITY: Defines the single canonical discriminated union API response envelope (Rule 28 & Rule 82).
// FLOW: Controllers/Filters/Interceptors -> ApiResponse<T> -> JSON HTTP wire payload matching frontend src/lib/api.ts.

import type { HttpStatus } from '@nestjs/common';

import type { PaginationMeta } from '@/core/types/pagination.types';

/**
 * Field-level validation failure descriptor returned inside ApiFailure.validationErrors (Rule 98).
 */
export interface ValidationErrorItem {
  /** Exact DTO property path (dot-notation for nested properties, e.g. "address.city"). */
  field: string;
  /** Human-readable validation message produced by class-validator or allowlisted mapper. */
  message: string;
}

/**
 * Canonical 2xx success response envelope.
 * Matches frontend Zod envelopeSchema in src/lib/api.ts 1:1.
 *
 * @typeParam T - Single explicitly typed payload shape (Rule 82).
 */
export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
  /** Present exclusively on paginated list responses (Rule 94); omitted otherwise. */
  meta?: PaginationMeta;
  /** Per-request UUID correlation identifier matching structured logs (Rule 14). */
  requestId: string;
  /** HttpStatus enum in source code; serialized to integer HTTP status over the wire (Rule 9). */
  statusCode?: HttpStatus | number;
}

/**
 * Canonical 4xx/5xx error response envelope.
 * data is ALWAYS null on errors; statusCode ALWAYS matches HTTP response status.
 */
export interface ApiFailure {
  success: false;
  message: string;
  data: null;
  /** Coarse error category (e.g. "NOT_FOUND", "VALIDATION_ERROR", "UNAUTHORIZED"). */
  error: string;
  /** Machine-readable DOMAIN.ENTITY.REASON code in SCREAMING_SNAKE_CASE (Rule 64). */
  errorCode: string;
  /** HttpStatus enum in source code; serialized to matching integer over the wire (Rule 9). */
  statusCode: HttpStatus | number;
  /** Per-request UUID correlation identifier matching structured error logs (Rule 14). */
  requestId: string;
  /** Present strictly on HTTP 400 DTO validation failures (Rule 98 & frontend api.ts). */
  validationErrors?: ValidationErrorItem[];
}

/**
 * Universal discriminated union response contract for all JSON API endpoints.
 * AI Notes: Never define custom wrapper envelopes inside feature sub-modules (WET/DRY Matrix).
 */
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

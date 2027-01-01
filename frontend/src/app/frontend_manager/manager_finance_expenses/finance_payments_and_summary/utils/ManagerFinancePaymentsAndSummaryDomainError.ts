// RESPONSIBILITY: Owns the module-local domain error type and safe error message mapping for Finance Payments & Summary.
import type { ValidationErrorItem } from '@/lib/api';

/**
 * @description Typed domain error raised when a finance API response returns `success: false`.
 * @dependencies Uses `ValidationErrorItem` from `@/lib/api`.
 * @edge-case Preserves backend `validationErrors[]` for inline RHF field mapping without exposing raw stack traces.
 */
export class ManagerFinancePaymentsAndSummaryDomainError extends Error {
  readonly validationErrors?: ValidationErrorItem[];
  readonly statusCode?: number;

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[], statusCode?: number) {
    super(safeBackendMessage);
    this.name = 'ManagerFinancePaymentsAndSummaryDomainError';
    this.validationErrors = validationErrors;
    this.statusCode = statusCode;
  }
}

/**
 * @description Extracts a safe user-facing message strictly from domain errors; falls back to localized text for runtime/network errors.
 * @dependencies ManagerFinancePaymentsAndSummaryDomainError.
 * @edge-case Never exposes raw JS Error.message, network stack details, or internal strings to the UI.
 */
export function getManagerFinancePaymentsAndSummaryErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ManagerFinancePaymentsAndSummaryDomainError && error.message.trim()) {
    return error.message;
  }
  return fallback;
}

/** Domain error class differentiating 4xx business errors from 5xx infrastructure failures. */
export class SuperadminAnalyticsReportsHealthDomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'SuperadminAnalyticsReportsHealthDomainError';
    this.statusCode = statusCode;
  }
}

/** Surfaces verified 4xx domain feedback while keeping 5xx/network messages generic. */
export function resolveSuperadminAnalyticsReportsHealthFeedback(error: unknown, fallback: string): string {
  if (error instanceof SuperadminAnalyticsReportsHealthDomainError && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}

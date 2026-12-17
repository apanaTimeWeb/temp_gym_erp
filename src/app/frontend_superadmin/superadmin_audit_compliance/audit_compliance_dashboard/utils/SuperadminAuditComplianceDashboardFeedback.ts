/** Domain error class distinguishing verified 4xx responses from 5xx/network faults. */
export class SuperadminAuditComplianceDashboardDomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'SuperadminAuditComplianceDashboardDomainError';
    this.statusCode = statusCode;
  }
}

/** Surfaces verified 4xx domain feedback while mapping 5xx/infra faults to localized fallback. */
export function resolveSuperadminAuditComplianceDashboardFeedback(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof SuperadminAuditComplianceDashboardDomainError && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}

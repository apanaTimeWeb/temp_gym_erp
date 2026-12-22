// RESPONSIBILITY: Module-local typed domain error for preserving safe server-authored ApiFailure messages inside reports_overview.

/**
 * @description Represents a structured domain failure returned by the reports_overview API envelope.
 * @dependencies None.
 * @edge-case Only messages carried on this class are surfaced directly to users; unknown errors fall back to localized copy.
 */
export class ManagerReportsOverviewDomainError extends Error {
  public readonly statusCode?: number;
  public readonly errorCode?: string;

  constructor(message: string, options?: { statusCode?: number; errorCode?: string }) {
    super(message);
    this.name = 'ManagerReportsOverviewDomainError';
    this.statusCode = options?.statusCode;
    this.errorCode = options?.errorCode;
  }
}

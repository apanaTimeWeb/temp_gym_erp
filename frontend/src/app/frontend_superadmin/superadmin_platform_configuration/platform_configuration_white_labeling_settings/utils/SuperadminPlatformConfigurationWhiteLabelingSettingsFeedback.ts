// RESPONSIBILITY: Sanitizes API error messages and provides domain-error classification for White-labeling settings.
import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bfrom\b|\bwhere\b|prisma|sequelize|postgres|mongodb|sqlite|sqlstate|econn|enotfound|etimedout|stack|at\s+\w+\s*\(|typeerror|referenceerror|syntaxerror|internal server error|exception|traceback|undefined\s+is\s+not|cannot\s+read\s+propert)/i;

/** Masks 5xx, empty, or SQL/ORM/stack error strings while preserving verified safe 4xx messages. */
export function sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
  message: unknown,
  statusCode?: number,
  fallback = '',
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof message !== 'string') return fallback;
  const trimmed = message.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

export class SuperadminPlatformConfigurationWhiteLabelingDomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'SuperadminPlatformConfigurationWhiteLabelingDomainError';
    this.statusCode = statusCode;
  }
}

/** Surfaces verified safe domain feedback while hiding infrastructure exception details. */
export function resolveSuperadminPlatformConfigurationWhiteLabelingSettingsFeedback(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof SuperadminPlatformConfigurationWhiteLabelingDomainError) {
    return sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(error.message, error.statusCode, fallback);
  }
  if (error instanceof Error && error.name.endsWith('FormApiError')) {
    return sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(error.message, undefined, fallback);
  }
  return fallback;
}

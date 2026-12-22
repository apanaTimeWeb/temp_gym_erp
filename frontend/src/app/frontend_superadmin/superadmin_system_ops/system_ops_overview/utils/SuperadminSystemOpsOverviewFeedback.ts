// RESPONSIBILITY: Sanitizes API error messages for System Ops overview while preserving safe 4xx feedback.
import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bfrom\b|\bwhere\b|prisma|sequelize|postgres|mongodb|sqlite|sqlstate|econn|enotfound|etimedout|stack|at\s+\w+\s*\(|typeerror|referenceerror|syntaxerror|internal server error|exception|traceback|undefined\s+is\s+not|cannot\s+read\s+propert)/i;

/** Masks 5xx, empty, or SQL/ORM/stack error strings while preserving verified safe 4xx messages. */
export function sanitizeSuperadminSystemOpsOverviewMessage(
  message: unknown,
  statusCode?: number,
  fallback = 'Failed to load system operations summary.',
): string {
  if (typeof statusCode === 'number' && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (typeof message !== 'string') return fallback;
  const trimmed = message.trim();
  if (!trimmed || UNSAFE_ERROR_PATTERN.test(trimmed)) return fallback;
  return trimmed;
}

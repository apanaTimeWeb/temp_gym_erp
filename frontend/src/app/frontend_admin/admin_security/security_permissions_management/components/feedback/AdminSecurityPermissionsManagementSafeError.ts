// RESPONSIBILITY: Masks sensitive internal error details before exposing any message to the UI.
// DATA FLOW: Unknown thrown error → pattern & status checks → safe plain-text message or null.
import { StatusCodes } from 'http-status-codes';

const MAX_SAFE_MESSAGE_LENGTH = 200;

const UNSAFE_ERROR_PATTERN =
  /(\b(?:select|insert|update|delete|drop|alter|truncate)\b.+\b(?:from|into|table|where)\b|sqlstate|syntax error|prisma|sequelize|typeorm|postgres|mysql|mongodb|econnrefused|econnreset|etimedout|enotfound|fetch failed|network error|failed to fetch|typeerror:|referenceerror:|rangeerror:|syntaxerror:|<[^>]+>|\bat\s+\S+\s*\([^)]*:\d+:\d+\)|[a-z]:\\|\/(?:usr|var|home|app|src|node_modules)\/|stack trace)/i;

function extractStatusCode(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null;
  const candidate = error as { statusCode?: unknown; status?: unknown };
  if (typeof candidate.statusCode === 'number' && Number.isInteger(candidate.statusCode)) return candidate.statusCode;
  if (typeof candidate.status === 'number' && Number.isInteger(candidate.status)) return candidate.status;
  return null;
}

export function getSafeAdminSecurityPermissionsManagementErrorMessage(error: unknown): string | null {
  const statusCode = extractStatusCode(error);
  if (statusCode !== null && statusCode >= StatusCodes.INTERNAL_SERVER_ERROR) return null;

  let rawMessage: string | null = null;
  if (error instanceof Error && error.message.trim()) rawMessage = error.message.trim();
  else if (typeof error === 'object' && error !== null && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) rawMessage = message.trim();
  }

  if (!rawMessage) return null;
  if (rawMessage.length > MAX_SAFE_MESSAGE_LENGTH) return null;
  if (/[\r\n]/.test(rawMessage)) return null;
  if (UNSAFE_ERROR_PATTERN.test(rawMessage)) return null;
  return rawMessage;
}

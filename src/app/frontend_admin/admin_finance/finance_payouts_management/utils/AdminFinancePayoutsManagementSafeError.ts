// RESPONSIBILITY: Masks raw server/network/SQL/HTML/JS exceptions into safe user-facing messages for finance_payouts_management.
// DATA FLOW: query/mutation error -> status & content check -> safe 4xx plain text or localized fallback string.

import { StatusCodes } from 'http-status-codes';

const MAX_SAFE_MESSAGE_LENGTH = 200;
const UNSAFE_MESSAGE_PATTERN = /<[^>]+>|script:|javascript:|select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from|stack\s*trace|\bat\s+\S+\s+\(|typeerror|referenceerror|syntaxerror|prisma|sequelize|postgres|econn|etimedout|\/[a-z0-9_.-]+\/[a-z0-9_.-]+/i;

function extractNumericStatus(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as { status?: unknown; statusCode?: unknown };
  if (typeof candidate.status === 'number' && Number.isFinite(candidate.status)) return candidate.status;
  if (typeof candidate.statusCode === 'number' && Number.isFinite(candidate.statusCode)) return candidate.statusCode;
  return null;
}

/**
 * Returns a sanitized plain-text message for expected 4xx responses and always returns the
 * localized fallback for 5xx, network, malformed, or potentially sensitive error payloads.
 */
export function getSafeAdminFinancePayoutsErrorMessage(error: unknown, fallback: string): string {
  const status = extractNumericStatus(error);
  if (status === null || status < StatusCodes.BAD_REQUEST || status >= StatusCodes.INTERNAL_SERVER_ERROR) {
    return fallback;
  }
  if (!error || typeof error !== 'object') return fallback;
  const message = (error as { message?: unknown }).message;
  if (typeof message !== 'string') return fallback;
  const trimmed = message.trim();
  if (!trimmed || trimmed.length > MAX_SAFE_MESSAGE_LENGTH || UNSAFE_MESSAGE_PATTERN.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}

import { StatusCodes } from 'http-status-codes';

const UNSAFE_ERROR_PATTERN =
  /(\bselect\b|\binsert\b|\bupdate\b|\bdelete\b|\bfrom\b|\bwhere\b|prisma|sequelize|postgres|mongodb|sqlite|sqlstate|econn|enotfound|etimedout|stack|at\s+\w+\s*\(|typeerror|referenceerror|syntaxerror|internal server error|exception|traceback|undefined\s+is\s+not|cannot\s+read\s+propert)/i;

/** Masks 5xx, empty, or SQL/ORM/stack error strings while preserving verified safe 4xx messages. */
export function sanitizeSuperadminAuditComplianceGlobalAuditMessage(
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

/** Domain error class and UUIDv4 idempotency helper for Global Audit Overview. */
export class SuperadminAuditComplianceGlobalAuditOverviewDomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'SuperadminAuditComplianceGlobalAuditOverviewDomainError';
    this.statusCode = statusCode;
  }
}

/** Surfaces verified safe 4xx domain errors cleanly while mapping 5xx/infra/unsafe faults to localized fallback. */
export function resolveSuperadminAuditComplianceGlobalAuditOverviewFeedback(
  error: unknown,
  fallback: string,
): string {
  if (error instanceof SuperadminAuditComplianceGlobalAuditOverviewDomainError) {
    return sanitizeSuperadminAuditComplianceGlobalAuditMessage(error.message, error.statusCode, fallback);
  }
  return fallback;
}

/** Generates an RFC-4122 UUIDv4 idempotency key for async audit export requests. */
export function createSuperadminAuditComplianceGlobalAuditOverviewIdempotencyKey(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

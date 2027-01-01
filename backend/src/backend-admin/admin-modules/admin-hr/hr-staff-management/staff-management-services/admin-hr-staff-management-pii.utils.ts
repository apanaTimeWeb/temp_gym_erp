// RESPONSIBILITY: Provides PII masking, redaction, SHA-256 idempotency hashing, and strict civil ISO date parsing (Rules 35, 53, 71).
// FLOW: Domain/Mapper/Orchestrator -> PII utilities -> safe masked display, redacted audit, validated dates.

import { createHash } from 'node:crypto';

import { HR_STAFF_MASK_PREFIX } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';
import { HrStaffInvalidJoinDateException } from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-exceptions/admin-hr-staff-management.exceptions';

const SENSITIVE_AUDIT_KEYS = new Set([
  'aadhaar',
  'aadhaarEncrypted',
  'aadhaar_encrypted',
  'bankAccountNumber',
  'bankAccountEncrypted',
  'bank_account_encrypted',
  'upiId',
  'upiIdEncrypted',
  'upi_id_encrypted',
  'panNumber',
  'panEncrypted',
  'pan_encrypted',
  'temporaryPassword',
]);

/** Returns true when input matches an unchanged masked placeholder echoed by the client. */
export function isMaskedPiiPlaceholder(value: string): boolean {
  return value.startsWith(HR_STAFF_MASK_PREFIX);
}

/** Masks Aadhaar, bank account, or PAN leaving only the last 4 characters visible. */
export function maskTrailingFour(plaintext: string): string {
  if (plaintext.length === 0) return '';
  return plaintext.length <= 4 ? HR_STAFF_MASK_PREFIX : `${HR_STAFF_MASK_PREFIX}${plaintext.slice(-4)}`;
}

/** Masks a UPI VPA keeping the first character and provider handle only (e.g. `r***@upi`). */
export function maskUpiId(upi: string): string {
  if (upi.length === 0) return '';
  const at = upi.indexOf('@');
  return at <= 0 ? HR_STAFF_MASK_PREFIX : `${HR_STAFF_MASK_PREFIX}${upi.slice(at)}`;
}

/** Computes a SHA-256 hex digest so idempotency records never hold plaintext PII or passwords. */
export function hashSensitiveForIdempotency(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Scrubs encrypted and plaintext PII plus temporary passwords from audit & outbox payloads. */
export function redactStaffAuditPayload(payload: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(payload)) {
    if (SENSITIVE_AUDIT_KEYS.has(key)) {
      out[key] = val ? '[REDACTED]' : '';
    } else {
      out[key] = val;
    }
  }
  return out;
}

/**
 * Validates a civil ISO calendar date (`YYYY-MM-DD` or zoned ISO timestamp) rejecting Feb-30 rollover.
 * Returns canonical `YYYY-MM-DD` for PostgreSQL `date` columns.
 */
export function parseCivilIsoDate(value: string): string {
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(trimmed);
  if (!match) {
    throw new HrStaffInvalidJoinDateException();
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new HrStaffInvalidJoinDateException();
  }
  if (
    trimmed.length > 10 &&
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(trimmed)
  ) {
    throw new HrStaffInvalidJoinDateException();
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

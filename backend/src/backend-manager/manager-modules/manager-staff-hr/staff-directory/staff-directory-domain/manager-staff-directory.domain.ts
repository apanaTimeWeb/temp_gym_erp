// RESPONSIBILITY: Pure domain helpers for staff normalization, KYC redaction, PII masking, and PG error checks (Rules 53, 89).
// FLOW: Services/Repositories/Mappers -> call pure deterministic helpers (zero ORM imports).

import { randomBytes } from 'node:crypto';

import type { StaffDirGender } from '@/backend-manager/manager-modules/manager-staff-hr/staff-directory/staff-directory-constants/manager-staff-directory.constants';

/** Normalizes FE salaryType labels to DB uppercase MONTHLY | DAILY. */
export function normalizeSalaryTypeDb(raw?: string): 'MONTHLY' | 'DAILY' {
  return raw?.trim().toUpperCase() === 'DAILY' ? 'DAILY' : 'MONTHLY';
}

/** Projects DB salary_type back to FE enum label Monthly | Daily. */
export function toSalaryTypeWire(raw?: string): 'Monthly' | 'Daily' {
  return raw?.trim().toUpperCase() === 'DAILY' ? 'Daily' : 'Monthly';
}

/** Normalizes gender strictly to MALE | FEMALE | OTHER. */
export function normalizeGenderDb(raw?: string): StaffDirGender {
  const upper = raw?.trim().toUpperCase();
  if (upper === 'FEMALE' || upper === 'OTHER') return upper;
  return 'MALE';
}

/** Validates & normalizes phone strings within DB varchar(20) ceiling (null if invalid). */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > (hasPlus ? 19 : 20)) return null;
  return hasPlus ? `+${digits}` : digits;
}

/** Generates a collision-resistant employee code within varchar(32). */
export function generateEmployeeCode(): string {
  return `EMP-${randomBytes(4).toString('hex').toUpperCase()}`;
}

/** Redacts plaintext KYC fields before idempotency fingerprinting/storage, outbox, or audit logging (Rule 53). */
export function redactKycFields(input: Record<string, unknown>): Record<string, unknown> {
  const clone: Record<string, unknown> = { ...input };
  for (const key of ['aadhaar', 'panNumber', 'bankAccountNumber', 'upiId', 'temporaryPassword']) {
    if (key in clone && clone[key] !== undefined && clone[key] !== null && clone[key] !== '') {
      clone[key] = '[REDACTED]';
    }
  }
  return clone;
}

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters. */
export function escapeLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Masks phone numbers for RAG/AI Markdown projections (Rule 53). */
export function maskPhoneForRag(phone: string | null | undefined): string {
  const digits = (phone ?? '').replace(/\D/g, '');
  return digits.length < 4 ? (digits ? '****' : '—') : `******${digits.slice(-4)}`;
}

/** Masks email addresses for RAG/AI Markdown projections (Rule 53). */
export function maskEmailForRag(email: string | null | undefined): string {
  if (!email || !email.includes('@')) return email ? '***' : '—';
  const [local, domain] = email.split('@');
  return `${local ? local.slice(0, 1) : '*'}***@${domain ?? '***'}`;
}

/** Detects PostgreSQL unique constraint violation code 23505. */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  return candidate.code === '23505' || candidate.driverError?.code === '23505';
}

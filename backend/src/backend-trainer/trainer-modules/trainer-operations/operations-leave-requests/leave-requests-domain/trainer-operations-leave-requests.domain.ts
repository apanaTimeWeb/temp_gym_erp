// RESPONSIBILITY: Pure ORM-free domain logic for civil date validation, inclusive day math, XSS stripping, and safe URL checks (Rules 46, 71, 89).
// FLOW: Services / Mappers -> pure helpers (zero DB or NestJS imports).

import { TrainerLeaveInvalidDateRangeException } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-exceptions/trainer-operations-leave-requests.exceptions';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** Validates a civil YYYY-MM-DD date string strictly (rejects 2026-02-30, etc.). */
export function assertValidLeaveDate(raw: string): string {
  const trimmed = raw.trim();
  if (!ISO_DATE_RE.test(trimmed)) {
    throw new TrainerLeaveInvalidDateRangeException('Dates must be in YYYY-MM-DD format.');
  }
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new TrainerLeaveInvalidDateRangeException('Leave date is not a valid calendar day.');
  }
  return trimmed;
}

/** Validates startDate <= endDate and returns normalized civil dates plus inclusive totalDays. */
export function validateAndComputeLeaveRange(
  startRaw: string,
  endRaw: string,
): { startDate: string; endDate: string; totalDays: number } {
  const startDate = assertValidLeaveDate(startRaw);
  const endDate = assertValidLeaveDate(endRaw);
  if (endDate < startDate) {
    throw new TrainerLeaveInvalidDateRangeException();
  }
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  return { startDate, endDate, totalDays: Math.floor((endMs - startMs) / DAY_MS) + 1 };
}

/** Normalizes PG date column or Date instance to civil YYYY-MM-DD. */
export function formatLeaveCivilDate(value: string | Date): string {
  return typeof value === 'string' ? value.slice(0, 10) : value.toISOString().slice(0, 10);
}

/** Computes inclusive calendar days between two already-validated YYYY-MM-DD strings. */
export function computeLeaveTotalDays(startDate: string, endDate: string): number {
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  return Math.max(1, Math.floor((endMs - startMs) / DAY_MS) + 1);
}

/** Strips HTML tags and ASCII control characters from user-supplied leave reason text (Rule 46). */
export function sanitizeLeaveReason(reason: string): string {
  const withoutTags = reason.replace(/<[^>]*>/g, '');
  let cleaned = '';
  for (let i = 0; i < withoutTags.length; i += 1) {
    const code = withoutTags.charCodeAt(i);
    cleaned += code <= 0x1f || code === 0x7f ? ' ' : withoutTags[i];
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

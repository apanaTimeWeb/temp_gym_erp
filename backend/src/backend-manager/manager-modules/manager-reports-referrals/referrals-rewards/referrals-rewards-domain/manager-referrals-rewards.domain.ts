// RESPONSIBILITY: Pure framework-free domain rules for phone normalization, claim eligibility, conversion rate, and PG error detection (Rules 34, 95, 109).
// FLOW: Services/Orchestrator -> pure domain helpers (zero NestJS/TypeORM imports).

import {
  ReferralNotEligibleForClaimException,
  ReferralRewardAlreadyClaimedException,
  ReferralRewardExpiredException,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-exceptions/manager-referrals-rewards.exceptions';

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
export function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Normalizes an Indian phone input by removing spaces/hyphens and keeping last 10 digits with optional +91 normalized cleanly. */
export function normalizeRefereePhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

/** Masks sensitive phone strings strictly for non-UI outputs (e.g. RAG markdown, logs — Rule 117). */
export function maskPhoneForSafeOutput(phone: string): string {
  const clean = phone.trim();
  if (!clean) return '—';
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 2)}****${clean.slice(-4)}`;
}

/** Computes conversion rate percentage clamped to [0, 100] with 1-decimal precision. */
export function computeConversionRate(totalConverted: number, totalReferrals: number): number {
  if (totalReferrals <= 0 || totalConverted <= 0) return 0;
  const pct = Math.round((totalConverted / totalReferrals) * 1000) / 10;
  return Math.min(100, Math.max(0, pct));
}

/** Checks YYYY-MM-DD expiry date against current UTC date string (strictly before today = expired). */
export function isRewardExpired(rewardExpiryDate: string | null, todayUtcDate: string): boolean {
  if (!rewardExpiryDate) return false;
  return rewardExpiryDate < todayUtcDate;
}

/** Enforces reward claim invariants before issuing an atomic conditional UPDATE. */
export function assertReferralClaimable(
  status: string,
  rewardStatus: string,
  rewardExpiryDate: string | null,
  todayUtcDate: string,
): void {
  if (rewardStatus === 'CLAIMED') {
    throw new ReferralRewardAlreadyClaimedException();
  }
  if (status !== 'JOINED' || rewardStatus !== 'PENDING') {
    throw new ReferralNotEligibleForClaimException();
  }
  if (isRewardExpired(rewardExpiryDate, todayUtcDate)) {
    throw new ReferralRewardExpiredException();
  }
}

/** Returns true when a driver error wraps PostgreSQL unique_violation (23505). */
export function isPgUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const record = error as { code?: unknown; driverError?: { code?: unknown } };
  return record.code === '23505' || record.driverError?.code === '23505';
}

// RESPONSIBILITY: Pure masking and masked-echo helpers protecting bank account and UPI PII across API responses (Rules 35, 53, 89).
// FLOW: Mapper & Orchestrator -> maskBankAccountNumber / maskUpiId / isMaskedPayoutEcho.

import { TRAINER_PERSONAL_PROFILE_PATTERNS } from '@/backend-trainer/trainer-modules/trainer-account/account-personal-profile/personal-profile-constants/trainer-account-personal-profile.constants';

/**
 * Masks bank account numbers retaining only up to the last 4 characters (Rules 35, 53).
 *
 * @param raw - Plaintext account number or null.
 * @returns Masked display string or null when absent/empty.
 */
export function maskBankAccountNumber(raw: string | null): string | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }
  const clean = raw.trim();
  if (clean.length <= 4) {
    return '*'.repeat(clean.length);
  }
  return `${'*'.repeat(Math.min(clean.length - 4, 10))}${clean.slice(-4)}`;
}

/**
 * Masks UPI VPAs retaining leading 2 characters and provider suffix (Rules 35, 53).
 *
 * @param raw - Plaintext UPI VPA or null.
 * @returns Masked display string or null when absent/empty.
 */
export function maskUpiId(raw: string | null): string | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }
  const clean = raw.trim();
  const atIndex = clean.indexOf('@');
  if (atIndex <= 0) {
    return '***';
  }
  const visible = clean.slice(0, Math.min(2, atIndex));
  return `${visible}***${clean.slice(atIndex)}`;
}

/**
 * Detects whether a PATCH payload value is a masked echo originally returned by GET.
 *
 * @param value - Client-submitted payout field value.
 * @returns True when value contains mask characters and must preserve existing ciphertext.
 */
export function isMaskedPayoutEcho(value: string): boolean {
  return TRAINER_PERSONAL_PROFILE_PATTERNS.MASKED_INDICATOR.test(value);
}

/** Validates safe http(s) URL before echoing profilePhotoUrl to clients. */
export function toSafePhotoUrl(raw: string | null): string | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

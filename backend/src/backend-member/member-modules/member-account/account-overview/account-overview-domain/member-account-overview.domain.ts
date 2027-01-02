// RESPONSIBILITY: Pure domain helpers for Member Portal (timezone resolution & PII masking for RAG/audit — zero ORM imports).
// FLOW: Used by services and RAG mapper within account-overview.

import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { MEMBER_ACCOUNT_OVERVIEW_LIMITS } from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';

/** Resolves a validated IANA branch timezone, falling back to Asia/Kolkata safely. */
export function resolveMemberTimezone(branchTimezone: string | null): string {
  return branchTimezone && isValidIanaTimezone(branchTimezone)
    ? branchTimezone
    : MEMBER_ACCOUNT_OVERVIEW_LIMITS.DEFAULT_TIMEZONE;
}

/** Masks a phone number keeping only the last 4 digits for RAG markdown projections. */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return '—';
  const trimmed = phone.trim();
  if (trimmed.length <= 4) return '****';
  return `****${trimmed.slice(-4)}`;
}

/** Masks an email address preserving domain for RAG markdown projections. */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return '—';
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return '***';
  return `${parts[0].slice(0, 1)}***@${parts[1]}`;
}

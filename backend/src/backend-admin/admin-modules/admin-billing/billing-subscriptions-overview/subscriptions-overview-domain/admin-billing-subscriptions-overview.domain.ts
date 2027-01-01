// RESPONSIBILITY: Pure domain math for tier derivation, BIGINT minor-unit savings, storage GB, and renewal days (Rules 95, 109, 118).
// FLOW: Mapper/Service -> pure domain helpers (zero ORM deps).

import type { OverviewPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';

const MS_PER_DAY = 86_400_000;

const ENT_TIER_RE = /(?:^|[^A-Z0-9])ENTERPRISE(?:$|[^A-Z0-9])/;
const ENT_NEG_RE = /(?:^|[^A-Z0-9])(?:NON|NOT|NO)[- _]+ENTERPRISE(?:$|[^A-Z0-9])/;
const PRO_TIER_RE = /(?:^|[^A-Z0-9])PRO(?:$|[^A-Z0-9])/;
const PRO_NEG_RE = /(?:^|[^A-Z0-9])(?:NON|NOT|NO)[- _]+PRO(?:$|[^A-Z0-9])/;
const GROWTH_TIER_RE = /(?:^|[^A-Z0-9])GROWTH(?:$|[^A-Z0-9])/;
const GROWTH_NEG_RE = /(?:^|[^A-Z0-9])(?:NON|NOT|NO)[- _]+GROWTH(?:$|[^A-Z0-9])/;

export function deriveOverviewPlanTier(code: string): OverviewPlanTier {
  const upper = code.trim().toUpperCase();
  if (ENT_TIER_RE.test(upper) && !ENT_NEG_RE.test(upper)) return 'ENTERPRISE';
  if (PRO_TIER_RE.test(upper) && !PRO_NEG_RE.test(upper)) return 'PRO';
  if (GROWTH_TIER_RE.test(upper) && !GROWTH_NEG_RE.test(upper)) return 'GROWTH';
  return 'STARTER';
}

export function toMinorBigInt(value: string | number | null | undefined): bigint {
  if (value === null || value === undefined) return 0n;
  return BigInt(String(value).trim() || '0');
}

export function toSafeMinorNumber(minor: bigint): number {
  const num = Number(minor);
  return Number.isSafeInteger(num) ? num : 0;
}

export function computeAnnualSavingsMinor(monthlyMinor: bigint, annualMinor: bigint): bigint {
  const annualized = monthlyMinor * 12n;
  return annualMinor > 0n && annualized > annualMinor ? annualized - annualMinor : 0n;
}

export function computeDaysUntilRenewal(expiresAt: Date | string, now: Date = new Date()): number {
  const expMs = expiresAt instanceof Date ? expiresAt.getTime() : Date.parse(expiresAt);
  if (!Number.isFinite(expMs)) return 0;
  return Math.max(0, Math.ceil((expMs - now.getTime()) / MS_PER_DAY));
}

export function computeOverviewStorageGb(dbGb: string | number | null, binGb: string | number | null): number {
  const a = dbGb === null ? 0 : Number(dbGb);
  const b = binGb === null ? 0 : Number(binGb);
  return Math.max(0, Math.round((Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0)));
}

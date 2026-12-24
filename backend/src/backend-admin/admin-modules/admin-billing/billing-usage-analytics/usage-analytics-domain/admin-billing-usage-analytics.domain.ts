// RESPONSIBILITY: Pure domain helpers for plan tier normalization, storage calculation, and BIGINT minor-unit conversion (Rules 95, 109).
// FLOW: Services/Mapper -> pure domain helpers (zero ORM deps).

import { UsageInvalidTierException } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-exceptions/admin-billing-usage-analytics.exceptions';

import type { UsagePlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';

const VALID_TIERS: ReadonlySet<string> = new Set(['STARTER', 'GROWTH', 'PRO', 'ENTERPRISE']);

/** Normalizes FE TitleCase or canonical uppercase tier input strictly. */
export function normalizeUsagePlanTier(raw: string): UsagePlanTier {
  const upper = raw.trim().toUpperCase();
  if (!VALID_TIERS.has(upper)) throw new UsageInvalidTierException();
  return upper as UsagePlanTier;
}

/** Derives canonical uppercase tier label from plan code. */
export function deriveUsagePlanTier(code: string): UsagePlanTier {
  const upper = code.trim().toUpperCase();
  if (upper.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (upper.includes('PRO')) return 'PRO';
  if (upper.includes('GROWTH')) return 'GROWTH';
  return 'STARTER';
}

export function toMinorString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return BigInt(String(value).trim() || '0').toString();
}

export function toSafeMinorNumber(minorStr: string): number {
  const num = Number(minorStr);
  return Number.isSafeInteger(num) ? num : 0;
}

export function roundGb(value: string | number | null | undefined): number {
  const n = value === null || value === undefined ? 0 : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

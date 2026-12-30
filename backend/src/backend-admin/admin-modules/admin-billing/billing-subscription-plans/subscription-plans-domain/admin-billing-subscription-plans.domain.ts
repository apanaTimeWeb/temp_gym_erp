// RESPONSIBILITY: Pure domain helpers for plan tier derivation, UUID validation, and BIGINT minor-unit conversion (Rules 95, 109).
// FLOW: Services/Mapper -> pure domain helpers (zero ORM deps).

import { SUB_PLANS_PATTERNS } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-constants/admin-billing-subscription-plans.constants';
import { SubPlansInvalidIdException } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-exceptions/admin-billing-subscription-plans.exceptions';

import type { SaasPlanTier } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';

/** Validates RFC UUID planId path/body identifier. */
export function assertPlanUuid(raw: string): string {
  const trimmed = raw.trim();
  if (!SUB_PLANS_PATTERNS.UUID.test(trimmed)) throw new SubPlansInvalidIdException();
  return trimmed.toLowerCase();
}

/** Derives canonical uppercase tier label from plan code without inventing unknown tiers. */
export function derivePlanTier(code: string): SaasPlanTier {
  const upper = code.trim().toUpperCase();
  if (upper.includes('ENTERPRISE') || /(?:^|[_-])ENT(?:$|[_-])/.test(upper)) return 'ENTERPRISE';
  if (upper.includes('PRO')) return 'PRO';
  if (upper.includes('GROWTH')) return 'GROWTH';
  return 'STARTER';
}

/** Converts BIGINT string/number column to exact base-10 integer string (Rule 109). */
export function toMinorString(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '0';
  return BigInt(String(value).trim() || '0').toString();
}

/** Converts exact minor-unit string to JS safe integer. */
export function toSafeMinorNumber(minorStr: string): number {
  const num = Number(minorStr);
  return Number.isSafeInteger(num) ? num : 0;
}

/** Computes integer storage limit in GB from numeric db + binary storage columns. */
export function computeStorageGb(dbGb: string | number | null, binGb: string | number | null): number {
  const a = dbGb === null ? 0 : Number(dbGb);
  const b = binGb === null ? 0 : Number(binGb);
  return Math.max(0, Math.round((Number.isFinite(a) ? a : 0) + (Number.isFinite(b) ? b : 0)));
}

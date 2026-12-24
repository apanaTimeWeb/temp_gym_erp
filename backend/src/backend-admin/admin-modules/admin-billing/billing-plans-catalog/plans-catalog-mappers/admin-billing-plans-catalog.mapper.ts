// RESPONSIBILITY: Pure mapper converting TENANT_DB.membership_plans rows into Rule 109 PlanWire DTOs.
// FLOW: ReadRepository -> mapPlanRowToWire() -> Services (zero raw entity leaks).

import { PLANS_LIMITS } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';

import type {
  PlanWire,
  RawPlanRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';

function toNonNegInt(raw: number | string | null | undefined): number {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

/** Maps a raw membership_plans row into a Rule 109 compliant PlanWire DTO. */
export function mapPlanRowToWire(row: RawPlanRow): PlanWire {
  const price1MonthMinor = toNonNegInt(row.price_1_month_minor || row.price_minor);
  const price3MonthMinor = toNonNegInt(row.price_3_month_minor);
  const price6MonthMinor = toNonNegInt(row.price_6_month_minor);
  const price12MonthMinor = toNonNegInt(row.price_12_month_minor);
  const priceCustomMinor =
    row.price_custom_minor !== null && row.price_custom_minor !== undefined
      ? toNonNegInt(row.price_custom_minor)
      : undefined;
  const joiningFeeMinor = toNonNegInt(row.joining_fee_minor);
  const taxRateBps = toNonNegInt(row.tax_rate_bps);

  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? null,
    tier: row.tier,
    currency: row.currency || PLANS_LIMITS.DEFAULT_CURRENCY,
    durationDays: toNonNegInt(row.duration_days) || PLANS_LIMITS.DEFAULT_DURATION_DAYS,
    price1MonthMinor,
    price3MonthMinor,
    price6MonthMinor,
    price12MonthMinor,
    ...(priceCustomMinor !== undefined ? { priceCustomMinor } : {}),
    joiningFeeMinor,
    price1Month: price1MonthMinor,
    price3Month: price3MonthMinor,
    price6Month: price6MonthMinor,
    price12Month: price12MonthMinor,
    ...(priceCustomMinor !== undefined ? { priceCustom: priceCustomMinor } : {}),
    joiningFee: joiningFeeMinor,
    features: Array.isArray(row.features) ? row.features : [],
    isActive: Boolean(row.is_active),
    freezeAllowed: Boolean(row.freeze_allowed),
    ptSessionsIncluded: toNonNegInt(row.pt_sessions_included),
    taxRateBps,
    taxRate: Number((taxRateBps / 100).toFixed(2)),
  };
}

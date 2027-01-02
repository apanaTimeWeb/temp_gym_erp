// RESPONSIBILITY: Pure mappers converting raw SQL rows into canonical membership-lifecycle wire DTOs (Rules 34, 89, 109).
// FLOW: Repositories -> toPlanWire() / toMemberOptionWire() -> ApiSuccess<T>.

import { parsePlanFeatures } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-domain/manager-membership-lifecycle.domain';

import type {
  MembershipMemberOptionWire,
  PlanWire,
  RawMemberOverviewRow,
  RawMembershipPlanRow,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

/** Converts a TENANT_DB.membership_plans row to frontend-symmetric PlanWire (integer minor units). */
export function toPlanWire(row: RawMembershipPlanRow): PlanWire {
  return {
    id: row.id,
    name: row.name,
    tier: row.tier,
    price1Month: Math.trunc(Number(row.price_1_month_minor ?? 0)),
    price3Month: Math.trunc(Number(row.price_3_month_minor ?? 0)),
    price6Month: Math.trunc(Number(row.price_6_month_minor ?? 0)),
    price12Month: Math.trunc(Number(row.price_12_month_minor ?? 0)),
    ...(row.price_custom_minor !== null && row.price_custom_minor !== undefined
      ? { priceCustom: Math.trunc(Number(row.price_custom_minor)) }
      : {}),
    joiningFee: Math.trunc(Number(row.joining_fee_minor ?? 0)),
    taxRate: Number(row.tax_rate_bps ?? 0) / 100,
    ptSessionsIncluded: Math.trunc(Number(row.pt_sessions_included ?? 0)),
    freezeAllowed: Boolean(row.freeze_allowed),
    features: parsePlanFeatures(row.features),
    isActive: Boolean(row.is_active),
    currency: row.currency || 'INR',
  };
}

/** Converts a membership overview join row to frontend-symmetric member option DTO. */
export function toMemberOptionWire(row: RawMemberOverviewRow): MembershipMemberOptionWire {
  return {
    id: row.id,
    name: row.full_name,
    phone: row.phone,
    status: row.member_status,
    planName: row.plan_name ?? '',
    planId: row.plan_id ?? '',
    expiryDate: row.end_date ?? '',
    ...(row.subscription_status ? { subscriptionStatus: row.subscription_status } : {}),
    freezeFrom: row.freeze_from ?? null,
    freezeUntil: row.freeze_until ?? null,
  };
}

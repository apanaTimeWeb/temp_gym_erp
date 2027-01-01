// RESPONSIBILITY: Deterministic offline seed builders for membership-lifecycle unit tests and harness (Gate 8).
// FLOW: Unit tests -> buildSeededPlanRow() / buildSeededSubscription() -> typed fixtures.

import {
  MemberSubscriptionEntity,
  MemberSubscriptionStatus,
} from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-repositories/member-subscription.entity';

import type { RawMembershipPlanRow } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-types/manager-membership-lifecycle.types';

export const HARNESS_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_BRANCH_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_PLAN_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_MEMBER_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_SUB_ID = '66666666-6666-4666-8666-666666666666';
export const HARNESS_ACTOR_ID = '77777777-7777-4777-8777-777777777777';

/** Builds a deterministic minor-unit membership_plans row matching admin-billing DDL. */
export function buildSeededPlanRow(overrides?: Partial<RawMembershipPlanRow>): RawMembershipPlanRow {
  return {
    id: HARNESS_PLAN_ID,
    name: 'Gold Monthly',
    tier: 'GOLD',
    price_minor: 300000,
    price_1_month_minor: 300000,
    price_3_month_minor: 800000,
    price_6_month_minor: 1500000,
    price_12_month_minor: 2800000,
    price_custom_minor: 0,
    joining_fee_minor: 50000,
    tax_rate_bps: 1800,
    pt_sessions_included: 4,
    freeze_allowed: true,
    features: ['Cardio', 'Strength'],
    is_active: true,
    currency: 'INR',
    duration_days: 30,
    ...overrides,
  };
}

/** Builds a deterministic active member_subscriptions entity. */
export function buildSeededSubscription(overrides?: Partial<MemberSubscriptionEntity>): MemberSubscriptionEntity {
  const sub = new MemberSubscriptionEntity();
  sub.id = HARNESS_SUB_ID;
  sub.gymId = HARNESS_GYM_ID;
  sub.branchId = HARNESS_BRANCH_ID;
  sub.memberId = HARNESS_MEMBER_ID;
  sub.planId = HARNESS_PLAN_ID;
  sub.couponId = null;
  sub.totalMinor = 300000;
  sub.paidMinor = 200000;
  sub.dueMinor = 100000;
  sub.currency = 'INR';
  sub.startDate = '2026-12-01';
  sub.endDate = '2026-12-31';
  sub.freezeFrom = null;
  sub.freezeUntil = null;
  sub.actorId = HARNESS_ACTOR_ID;
  sub.status = MemberSubscriptionStatus.ACTIVE;
  sub.createdAt = new Date('2026-12-01T00:00:00.000Z');
  sub.updatedAt = new Date('2026-12-01T00:00:00.000Z');
  sub.deletedAt = null;
  return Object.assign(sub, overrides);
}

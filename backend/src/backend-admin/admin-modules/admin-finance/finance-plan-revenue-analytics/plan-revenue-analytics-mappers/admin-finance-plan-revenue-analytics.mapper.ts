// RESPONSIBILITY: Maps real TENANT_DB plan revenue rows into canonical PlanRevenueRecordView[] (Rule 109 minor units).
// FLOW: QueryService -> mapPlanRevenueRecord() -> filter/sort/paginate -> JSON or RAG.

import {
  computeRenewalRate,
  toMinorString,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-domain/admin-finance-plan-revenue-analytics.domain';

import type {
  PlanRevenueRawRow,
  PlanRevenueRecordView,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';

export function mapPlanRevenueRecord(row: PlanRevenueRawRow): PlanRevenueRecordView {
  const totalRevenueMinor = toMinorString(row.totalRevenueMinor);
  return {
    id: row.id,
    planName: row.planName,
    tier: row.tier,
    currency: row.currency,
    totalRevenue: toSafeMinorNumber(totalRevenueMinor),
    totalRevenueMinor,
    activeSubscriptions: Number(row.activeSubscriptions ?? 0),
    newSignups: Number(row.newSignups ?? 0),
    renewalRate: computeRenewalRate(row.repeatMembers, row.distinctMembers),
  };
}

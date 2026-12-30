// RESPONSIBILITY: Maps MASTER_DB subscription/meter rows + live TENANT_DB counts into canonical usage analytics JSON (zero fake points).
// FLOW: QueryService -> mapUsageAnalytics() -> HTTP JSON response.

import { USAGE_METRIC_KEYS } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-constants/admin-billing-usage-analytics.constants';
import {
  deriveUsagePlanTier,
  roundGb,
  toMinorString,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-domain/admin-billing-usage-analytics.domain';

import type {
  TenantResourceCounts,
  UsageAnalyticsView,
  UsageHistoryPointView,
  UsageMeterRawRow,
  UsagePlanCatalogItemView,
  UsagePlanCatalogRawRow,
  UsagePlanTier,
  UsageSubscriptionRawRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';

function resolveCatalogPlanTier(code: string, name: string): UsagePlanTier {
  const fromCode = deriveUsagePlanTier(code);
  if (fromCode !== 'STARTER') return fromCode;
  const upperName = name.trim().toUpperCase();
  if (upperName.includes('ENTERPRISE')) return 'ENTERPRISE';
  if (upperName.includes('PRO')) return 'PRO';
  if (upperName.includes('GROWTH')) return 'GROWTH';
  return 'STARTER';
}

function toDateOnly(value: string | Date): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function toIso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function mapUsageAnalytics(
  gymId: string,
  sub: UsageSubscriptionRawRow,
  meters: readonly UsageMeterRawRow[],
  counts: TenantResourceCounts,
  catalogPlans: readonly UsagePlanCatalogRawRow[] = [],
): UsageAnalyticsView {
  const latestByKey = new Map<string, number>();
  const historyByDate = new Map<string, { membersUsed: number; storageUsedGb: number; smsUsed: number }>();

  for (const row of meters) {
    const key = row.metric_key.trim().toUpperCase();
    const val = Number(row.metric_value ?? 0);
    const safeVal = Number.isFinite(val) && val > 0 ? val : 0;
    const dateKey = toDateOnly(row.period_date);
    if (!latestByKey.has(key)) latestByKey.set(key, safeVal);

    const point = historyByDate.get(dateKey) ?? { membersUsed: 0, storageUsedGb: 0, smsUsed: 0 };
    if (key === 'ACTIVE_MEMBERS') point.membersUsed = Math.round(safeVal);
    if (key === USAGE_METRIC_KEYS.SMS_SENT) point.smsUsed = Math.round(safeVal);
    if (key === USAGE_METRIC_KEYS.DATABASE_GB || key === USAGE_METRIC_KEYS.MEDIA_GB) {
      point.storageUsedGb = roundGb(point.storageUsedGb + safeVal);
    }
    historyByDate.set(dateKey, point);
  }

  const usageHistory: UsageHistoryPointView[] = [...historyByDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, p]) => ({ date, ...p }));

  const monthlyPriceMinor = toMinorString(sub.price_minor);
  const storageLimitGb = roundGb(roundGb(sub.db_limit_gb) + roundGb(sub.binary_limit_gb));
  const plans: UsagePlanCatalogItemView[] = catalogPlans.map((row) => {
    const priceMinorString = toMinorString(row.price_minor);
    return {
      id: row.id,
      code: row.code,
      name: row.name,
      planTier: resolveCatalogPlanTier(row.code, row.name),
      billingCycle: String(row.billing_cycle || 'MONTHLY').toUpperCase(),
      priceMinor: toSafeMinorNumber(priceMinorString),
      priceMinorString,
      currency: row.currency,
      memberLimit: Number(row.member_limit ?? 0),
      staffLimit: Number(row.max_staff ?? 0),
      branchLimit: Number(row.branch_limit ?? 0),
      storageLimitGb: roundGb(roundGb(row.db_limit_gb) + roundGb(row.binary_limit_gb)),
      isCurrent: row.id === sub.plan_id,
    };
  });

  return {
    tenantId: gymId,
    planId: sub.plan_id,
    planCode: sub.plan_code,
    planName: sub.plan_name,
    planTier: resolveCatalogPlanTier(sub.plan_code, sub.plan_name),
    billingCycleEnd: toIso(sub.expires_at),
    monthlyPrice: toSafeMinorNumber(monthlyPriceMinor),
    monthlyPriceMinor,
    currency: sub.currency,
    smsSent: Math.round(latestByKey.get(USAGE_METRIC_KEYS.SMS_SENT) ?? 0),
    smsLimit: Math.round(latestByKey.get(USAGE_METRIC_KEYS.SMS_LIMIT) ?? 0),
    databaseGb: roundGb(latestByKey.get(USAGE_METRIC_KEYS.DATABASE_GB) ?? 0),
    mediaGb: roundGb(latestByKey.get(USAGE_METRIC_KEYS.MEDIA_GB) ?? 0),
    storageLimitGb,
    activeMembers: counts.activeMembers,
    memberLimit: Number(sub.member_limit ?? 0),
    staffCount: counts.staffCount,
    staffLimit: Number(sub.max_staff ?? 0),
    branchCount: counts.branchCount,
    branchLimit: Number(sub.branch_limit ?? 0),
    apiCallsToday: Math.round(latestByKey.get(USAGE_METRIC_KEYS.API_CALLS_TODAY) ?? 0),
    apiCallsLimit: Math.round(latestByKey.get(USAGE_METRIC_KEYS.API_CALLS_LIMIT) ?? 0),
    usageHistory,
    plans,
  };
}

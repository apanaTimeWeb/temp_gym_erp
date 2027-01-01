// RESPONSIBILITY: Maps MASTER_DB subscription & invoice counts + TENANT_DB branch count into JSON and Rule 117 Markdown RAG projections.
// FLOW: QueryService -> mappers -> HTTP response.

import {
  computeAnnualSavingsMinor,
  computeDaysUntilRenewal,
  computeOverviewStorageGb,
  deriveOverviewPlanTier,
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-domain/admin-billing-subscriptions-overview.domain';

import type {
  ActiveSubscriptionRawRow,
  CurrentSubscriptionView,
  SubscriptionKpisView,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';

function toIso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function mapCurrentSubscription(row: ActiveSubscriptionRawRow, gymCount: number): CurrentSubscriptionView {
  const monthly = toMinorBigInt(row.price_minor);
  const annual = toMinorBigInt(row.price_annual_minor);
  const endIso = toIso(row.expires_at);
  return {
    id: row.id,
    planId: row.plan_id,
    planName: row.plan_name,
    tier: deriveOverviewPlanTier(row.plan_code),
    monthlyPrice: toSafeMinorNumber(monthly),
    monthlyPriceMinor: monthly.toString(),
    annualPrice: toSafeMinorNumber(annual),
    annualPriceMinor: annual.toString(),
    currency: row.currency,
    billingCycle: row.billing_cycle,
    status: row.status,
    currentPeriodStart: toIso(row.starts_at),
    currentPeriodEnd: endIso,
    nextBillingDate: endIso,
    autoRenew: Boolean(row.auto_renew),
    gymCount,
    memberLimit: Number(row.member_limit ?? 0),
    staffLimit: Number(row.max_staff ?? 0),
    storageGb: computeOverviewStorageGb(row.db_limit_gb, row.binary_limit_gb),
  };
}

export function mapSubscriptionKpis(
  row: ActiveSubscriptionRawRow,
  totalInvoices: number,
  now: Date = new Date(),
): SubscriptionKpisView {
  const monthly = toMinorBigInt(row.price_minor);
  const annual = toMinorBigInt(row.price_annual_minor);
  const savings = computeAnnualSavingsMinor(monthly, annual);
  const nextMinor = row.billing_cycle === 'ANNUAL' && annual > 0n ? annual : monthly;
  return {
    currentPlan: row.plan_name,
    monthlySpend: toSafeMinorNumber(monthly),
    monthlySpendMinor: monthly.toString(),
    totalInvoices,
    nextBillingAmount: toSafeMinorNumber(nextMinor),
    nextBillingAmountMinor: nextMinor.toString(),
    currency: row.currency,
    daysUntilRenewal: computeDaysUntilRenewal(row.expires_at, now),
    savedWithAnnual: toSafeMinorNumber(savings),
    savedWithAnnualMinor: savings.toString(),
  };
}

export function formatSubscriptionAsRag(sub: CurrentSubscriptionView): string {
  return [
    '# Current Subscription',
    '',
    `- Plan: ${sub.planName} (${sub.tier})`,
    `- Status: ${sub.status}`,
    `- Billing Cycle: ${sub.billingCycle}`,
    `- Auto-Renew: ${sub.autoRenew ? 'Enabled' : 'Disabled'}`,
    `- Monthly Price (Minor): ${sub.monthlyPriceMinor} ${sub.currency}`,
    `- Branches Used: ${sub.gymCount}`,
    `- Next Billing Date: ${sub.nextBillingDate}`,
  ].join('\n');
}

export function formatKpisAsRag(kpi: SubscriptionKpisView): string {
  return [
    '# Subscription KPIs',
    '',
    `- Current Plan: ${kpi.currentPlan}`,
    `- Monthly Spend (Minor): ${kpi.monthlySpendMinor} ${kpi.currency}`,
    `- Total Invoices: ${kpi.totalInvoices}`,
    `- Next Billing Amount (Minor): ${kpi.nextBillingAmountMinor} ${kpi.currency}`,
    `- Days Until Renewal: ${kpi.daysUntilRenewal}`,
    `- Saved With Annual (Minor): ${kpi.savedWithAnnualMinor} ${kpi.currency}`,
  ].join('\n');
}

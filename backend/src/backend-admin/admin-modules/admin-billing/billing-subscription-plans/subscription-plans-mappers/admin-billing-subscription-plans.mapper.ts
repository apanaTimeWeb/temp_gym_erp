// RESPONSIBILITY: Maps MASTER_DB plan catalog rows into canonical JSON view DTOs and Rule 117 Markdown RAG projections.
// FLOW: QueryService -> mappers -> HTTP response.

import {
  computeStorageGb,
  derivePlanTier,
  toMinorString,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-domain/admin-billing-subscription-plans.domain';

import type {
  SaasPlanCatalogRawRow,
  SaasPlanView,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';

function escapeCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim();
}

export function mapSaasPlanRow(row: SaasPlanCatalogRawRow, currentPlanId: string | null): SaasPlanView {
  const monthlyPriceMinor = toMinorString(row.price_minor);
  const annualPriceMinor = toMinorString(row.price_annual_minor);
  const setupFeeMinor = toMinorString(row.setup_fee_minor);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    tier: derivePlanTier(row.code),
    monthlyPrice: toSafeMinorNumber(monthlyPriceMinor),
    monthlyPriceMinor,
    annualPrice: toSafeMinorNumber(annualPriceMinor),
    annualPriceMinor,
    setupFeeMinor,
    currency: row.currency,
    billingCycle: row.billing_cycle,
    gymLimit: Number(row.branch_limit ?? 1),
    memberLimit: Number(row.member_limit ?? 0),
    staffLimit: Number(row.max_staff ?? 0),
    storageGb: computeStorageGb(row.db_limit_gb, row.binary_limit_gb),
    features: Array.isArray(row.features_json) ? row.features_json.map(String) : [],
    isPopular: false,
    isCurrent: currentPlanId !== null && row.id === currentPlanId,
  };
}

export function formatSaasPlansAsRag(plans: readonly SaasPlanView[]): string {
  if (plans.length === 0) return '# Subscription Plans\n\nNo active plans available.';
  return [
    `# Subscription Plans (${plans.length})`,
    '',
    '| Plan | Tier | Monthly (Minor) | Annual (Minor) | Currency | Branches | Members | Current |',
    '|---|---|---|---|---|---|---|---|',
    ...plans.map(
      (p) => `| ${escapeCell(p.name)} | ${p.tier} | ${p.monthlyPriceMinor} | ${p.annualPriceMinor} | ${p.currency} | ${p.gymLimit} | ${p.memberLimit} | ${p.isCurrent ? 'Yes' : 'No'} |`,
    ),
  ].join('\n');
}

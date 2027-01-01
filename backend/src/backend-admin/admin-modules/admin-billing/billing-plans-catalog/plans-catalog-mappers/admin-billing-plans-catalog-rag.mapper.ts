// RESPONSIBILITY: Autonomous RAG markdown formatters for membership plan catalog GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local rag mapper -> text/markdown.

import type { PlanWire } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';

function formatPlanBullet(plan: PlanWire): string {
  return `- **${plan.name}** (${plan.code}, ${plan.tier}) | Active: ${plan.isActive ? 'Yes' : 'No'} | 1M: ${plan.price1MonthMinor} | 3M: ${plan.price3MonthMinor} | 6M: ${plan.price6MonthMinor} | 12M: ${plan.price12MonthMinor} ${plan.currency} (minor units) | TaxBPS: ${plan.taxRateBps} | PT: ${plan.ptSessionsIncluded}`;
}

/** Projects paginated plan list into compact markdown bullets. */
export function mapPlansListToRag(plans: PlanWire[]): string {
  if (plans.length === 0) {
    return '# Membership Plans Catalog\n\nNo matching plans found.';
  }
  return ['# Membership Plans Catalog', '', ...plans.map(formatPlanBullet)].join('\n');
}

/** Projects single plan detail into compact markdown summary. */
export function mapPlanDetailToRag(plan: PlanWire): string {
  return [
    `# Membership Plan: ${plan.name}`,
    '',
    `- Code: ${plan.code}`,
    `- Tier: ${plan.tier}`,
    `- Status: ${plan.isActive ? 'Active' : 'Inactive'}`,
    `- Currency: ${plan.currency} (amounts in integer minor units)`,
    `- 1 Month: ${plan.price1MonthMinor}`,
    `- 3 Months: ${plan.price3MonthMinor}`,
    `- 6 Months: ${plan.price6MonthMinor}`,
    `- 12 Months: ${plan.price12MonthMinor}`,
    `- Joining Fee: ${plan.joiningFeeMinor}`,
    `- Freeze Allowed: ${plan.freezeAllowed ? 'Yes' : 'No'}`,
    `- PT Sessions Included: ${plan.ptSessionsIncluded}`,
    `- Tax Rate (bps): ${plan.taxRateBps}`,
    `- Features: ${plan.features.join(', ') || 'None'}`,
  ].join('\n');
}

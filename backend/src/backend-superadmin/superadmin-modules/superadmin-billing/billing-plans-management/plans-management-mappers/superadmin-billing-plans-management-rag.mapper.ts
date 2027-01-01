// RESPONSIBILITY: Local PII-free Markdown projection for GET /superadmin/saas-billing/plans?format=rag (Rule 117).
// FLOW: @RagResponse(mapPlansToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import { formatMinorUnitsForExport } from '@/core/utils/minor-unit.utils';

import type { PlanWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

function safeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/** Projects SaaS plans catalog into compact Markdown table. */
export function mapPlansToRag(items: PlanWireItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return '# Superadmin SaaS Plans\n\nNo subscription plans matched the supplied filters.';
  }
  const lines = [
    '# Superadmin SaaS Plans',
    '',
    '| Plan | Currency | Monthly | Annual | Members | Staff | Branches | Active Gyms | Status |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |',
  ];
  for (const plan of items) {
    const monthly = formatMinorUnitsForExport(BigInt(plan.priceMonthly), plan.currency);
    const annual = formatMinorUnitsForExport(BigInt(plan.priceAnnual), plan.currency);
    lines.push(
      `| ${safeCell(plan.name)} | ${plan.currency} | ${monthly} | ${annual} | ${plan.maxMembers} | ${plan.maxStaff} | ${plan.maxBranches} | ${plan.activeTenants} | ${plan.isArchived ? 'ARCHIVED' : 'ACTIVE'} |`,
    );
  }
  return lines.join('\n');
}

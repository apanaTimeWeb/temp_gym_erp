// RESPONSIBILITY: Pure Markdown RAG projections with PII masking for all 4 sales-overview GET routes (Rules 53, 117).
// FLOW: QueryController @RagResponse -> calls mapper on wire payload (zero DB/IO).

import {
  maskEmailForRag,
  maskPhoneForRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-domain/manager-sales-overview.domain';

import type {
  SalesAllMembershipsWireData,
  SalesMembershipReportWireData,
  SalesOverviewWireData,
  SalesPendingPaymentsWireData,
} from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-types/manager-sales-overview.types';

/** Renders GET /manager/sales/overview payload as clean Markdown (amounts in minor units). */
export function mapSalesOverviewToRag(data: SalesOverviewWireData): string {
  const lines = ['# Sales Overview (Monthly, Minor Units)', '', '| Month | Net Revenue | Store Revenue | New Members |', '|---|---:|---:|---:|'];
  if (data.monthlyRevenue.length === 0) {
    lines.push('| — | 0 | 0 | 0 |');
    return lines.join('\n');
  }
  for (const pt of data.monthlyRevenue) {
    lines.push(`| ${pt.month} | ${pt.revenue} | ${pt.storeRevenue} | ${pt.newMembers} |`);
  }
  return lines.join('\n');
}

/** Renders GET /manager/sales/membership-report payload as clean Markdown (amounts in minor units). */
export function mapMembershipReportToRag(data: SalesMembershipReportWireData): string {
  const lines = [
    '# Membership Report (Minor Units)',
    '',
    `Totals — Plans: ${data.total}, Active Members: ${data.totals.activeCount}, Receivable: ${data.totals.totalReceivable}, Received: ${data.totals.totalReceived}, Remaining: ${data.totals.remaining}, Refunds: ${data.totals.refunds}`,
    '',
    '| Plan | Receivable | Received | Remaining | Refund |',
    '|---|---:|---:|---:|---:|',
  ];
  for (const row of data.report) {
    lines.push(`| ${row.plan} | ${row.receivable} | ${row.received} | ${row.remaining} | ${row.refund} |`);
  }
  return lines.join('\n');
}

/** Renders GET /manager/sales/pending-payments with masked phone/email PII (Rule 53). */
export function mapPendingPaymentsToRag(data: SalesPendingPaymentsWireData): string {
  const lines = [
    '# Pending Payments (Minor Units, PII Masked)',
    '',
    `Total Outstanding: ${data.total} | Matching Members: ${data.totalCount}`,
    '',
    '| Member | Phone | Plan | Pending | Days Overdue |',
    '|---|---|---|---:|---:|',
  ];
  for (const m of data.members) {
    lines.push(`| ${m.name} | ${maskPhoneForRag(m.phone)} | ${m.plan} | ${m.pendingAmount} | ${m.daysOverdue} |`);
  }
  return lines.join('\n');
}

/** Renders GET /manager/sales/all-memberships with masked phone/email PII (Rule 53). */
export function mapAllMembershipsToRag(data: SalesAllMembershipsWireData): string {
  const lines = [
    '# All Memberships (Minor Units, PII Masked)',
    '',
    `Total Members: ${data.total} | Page: ${data.page} | Limit: ${data.limit}`,
    '',
    '| Member | Email | Phone | Plan | Status | Expiry | Paid |',
    '|---|---|---|---|---|---:|---:|',
  ];
  for (const m of data.members) {
    const planLabel = m.plan?.name ?? m.planId ?? 'Unassigned';
    lines.push(
      `| ${m.name} | ${maskEmailForRag(m.email)} | ${maskPhoneForRag(m.phone)} | ${planLabel} | ${m.status} | ${m.expiryDate || '—'} | ${m.paidAmount} |`,
    );
  }
  return lines.join('\n');
}

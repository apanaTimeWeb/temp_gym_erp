// RESPONSIBILITY: Rule 117 Markdown RAG projections for sales-overview GET endpoints (aggregates only; zero PII).
// FLOW: QueryController @RagResponse -> Markdown summary.

import type {
  ReferralDataPoint,
  SalesOverviewData,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';

export function mapSalesOverviewToRag(input: SalesOverviewData | { data: SalesOverviewData }): string {
  const data = 'data' in input && input.data && 'monthlyRevenue' in input.data ? input.data : (input as SalesOverviewData);
  const header = [
    `# Sales Overview (${data.range}: ${data.startDate} to ${data.endDate}, ${data.timezone})`,
    `- Active Currency: \`${data.currency}\` (mixedCurrencies=${data.hasMixedCurrencies})`,
    `- Buckets (${data.granularity}): ${data.monthlyRevenue.length}`,
  ];
  if (data.monthlyRevenue.length === 0) {
    return [...header, '', 'No sales or new-member activity recorded in this period.'].join('\n');
  }
  const rows = data.monthlyRevenue.map(
    (p) => `| ${p.date} | ${p.currency} ${p.revenueMinor} | ${p.newMembers} |`,
  );
  return [...header, '', '| Date | Revenue (minor) | New Members |', '|---|---|---|', ...rows].join('\n');
}

export function mapReferralSourcesToRag(input: ReferralDataPoint[] | { data: ReferralDataPoint[] }): string {
  const rows = Array.isArray(input) ? input : (input?.data ?? []);
  if (rows.length === 0) {
    return '# Sales Referral Sources\n\nNo attributed revenue recorded in this period.';
  }
  const lines = rows.map(
    (r) => `| ${r.source} (${r.sourceCode}) | ${r.currency} ${r.revenueMinor} | ${r.transactionCount} |`,
  );
  return ['# Sales Referral Sources', '', '| Source | Revenue (minor) | Transactions |', '|---|---|---|', ...lines].join('\n');
}

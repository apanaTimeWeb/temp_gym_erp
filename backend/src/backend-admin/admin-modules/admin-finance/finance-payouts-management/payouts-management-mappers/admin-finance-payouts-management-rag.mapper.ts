// RESPONSIBILITY: Autonomous safe RAG markdown formatters for payouts list, detail, P&L, and KPI GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> text/markdown.

import type {
  PayoutsKpiWire,
  PayoutWire,
  PnLEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

export function mapPayoutsListToRag(items: PayoutWire[]): string {
  if (items.length === 0) return '# Payouts\n\nNo matching payouts found.';
  const lines = items.map(
    (p) =>
      `- **${p.branchName}** (${p.month ?? 'N/A'}) | Net: ${p.netProfitMinor} ${p.currency} minor | ${p.payoutStatus}`,
  );
  return [`# Payouts (${items.length})`, '', ...lines].join('\n');
}

export function mapPayoutDetailToRag(p: PayoutWire): string {
  return `# Payout ${p.id}\n\n- Branch: ${p.branchName}\n- Month: ${p.month ?? 'N/A'}\n- Recipient: ${p.recipientName}\n- Net Profit: ${p.netProfitMinor} ${p.currency} minor\n- Status: ${p.payoutStatus}`;
}

export function mapPnlToRag(items: PnLEntryWire[]): string {
  if (items.length === 0) return '# P&L Statement\n\nNo P&L data available for selected filters.';
  const lines = items.map(
    (r) =>
      `- **${r.branchName}** (${r.month}) | Rev: ${r.revenueMinor} | EBITDA: ${r.ebitdaMinor} | Net: ${r.netProfitMinor} ${r.currency} minor`,
  );
  return [`# P&L Statement (${items.length})`, '', ...lines].join('\n');
}

export function mapPayoutKpisToRag(k: PayoutsKpiWire): string {
  return `# Payout KPIs (${k.currency})\n\n- Gross Revenue: ${k.totalGrossRevenueMinor} minor\n- Total Expenses: ${k.totalExpensesMinor} minor\n- Net Profit: ${k.totalNetProfitMinor} minor\n- Pending Payouts: ${k.pendingPayouts}`;
}

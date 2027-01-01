// RESPONSIBILITY: Projects affiliate payout ledger rows into compact RAG markdown without exposing bank PII (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapPayoutHistoryListToRag() -> text/markdown.

import type { AffiliatePayoutWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';

/** Projects paginated affiliate payout history into token-efficient RAG markdown. */
export function mapPayoutHistoryListToRag(items: readonly AffiliatePayoutWireItem[]): string {
  if (items.length === 0) {
    return '# Affiliate Payout History\nNo payout records match the current filter.';
  }
  const rows = items.map(
    (item) =>
      `- ${item.affiliateName} | ${item.amount} ${item.currency} | ${item.method} | ${item.status} | ref=${item.referenceId || 'N/A'} | ${item.paidAt}`,
  );
  return ['# Affiliate Payout History', ...rows].join('\n');
}

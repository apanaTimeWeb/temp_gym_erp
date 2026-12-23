// RESPONSIBILITY: Projects cancellation report rows into compact RAG markdown omitting owner PII (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapCancellationsToRag() -> text/markdown.

import type { CancellationsRecordWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-types/superadmin-analytics-reports-cancellations.types';

/** Projects cancellation report rows into token-efficient RAG markdown without owner identity PII. */
export function mapCancellationsToRag(items: readonly CancellationsRecordWire[]): string {
  if (items.length === 0) {
    return '# Cancellation Report\nNo cancelled gyms match the selected period.';
  }
  const rows = items.map(
    (item) =>
      `- ${item.gymName} | ${item.plan} | ${item.cancelledAt} | reason=${item.reason} | mrr=${item.mrr} | daysActive=${item.daysActive}`,
  );
  return ['# Cancellation Report', ...rows].join('\n');
}

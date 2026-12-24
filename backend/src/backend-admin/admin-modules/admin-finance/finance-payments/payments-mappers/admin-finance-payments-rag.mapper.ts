// RESPONSIBILITY: Autonomous PII-masked RAG markdown formatter for payments GET endpoints (Rules 35, 117).
// FLOW: ResponseInterceptor (?format=rag) -> mapPaymentsToRag() -> text/markdown.

import type { PaymentsListData } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';

/** Projects paginated masked payment records into compact markdown bullets. */
export function mapPaymentsToRag(payload: PaymentsListData): string {
  if (payload.payments.length === 0) return '# Payments\n\nNo matching payments found.';
  const lines = payload.payments.map(
    (p) =>
      `- **${p.invoiceNo}** | ${p.member?.name ?? 'Walk-in'} | ${p.amountMinor} ${p.currency} minor | ${p.method} | ${p.status}`,
  );
  return [`# Payments (${payload.total})`, '', ...lines].join('\n');
}

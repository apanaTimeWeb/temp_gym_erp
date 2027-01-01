// RESPONSIBILITY: Projects finance payments and summary into PII-masked Markdown for GET ?format=rag (Rules 35, 117).
// FLOW: QueryController (@RagResponse) -> mapFinance*ToRag -> text/markdown; charset=utf-8.

import { maskEmail, maskPhone } from '@/core/utils/sanitization.utils';

import type {
  FinancePaymentWireData,
  FinanceSummaryWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

function formatInr(minor: number): string {
  return `INR ${(minor / 100).toFixed(2)}`;
}

/** Renders payment list as Markdown masking member email/phone PII. */
export function mapFinancePaymentsListToRag(payload: {
  payments: FinancePaymentWireData[];
  total: number;
}): string {
  if (payload.payments.length === 0) {
    return '# Finance Payments\n\nNo payments matched the selected filters.';
  }
  const rows = payload.payments.map((p) => {
    const contact = p.member
      ? `${p.member.name} (${p.member.email ? maskEmail(p.member.email) : maskPhone(p.member.phone)})`
      : 'Member';
    return `| ${p.invoiceNumber} | ${contact} | ${formatInr(p.amount)} | ${p.method} | ${p.status} |`;
  });
  return [
    `# Finance Payments (${payload.total} total)`,
    '',
    '| Invoice | Member | Amount | Method | Status |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

/** Renders a member's payment history as Markdown. */
export function mapMemberPaymentsToRag(payments: FinancePaymentWireData[]): string {
  return mapFinancePaymentsListToRag({ payments, total: payments.length });
}

/** Renders Rule 118 net revenue summary as Markdown without raw defaulter phone numbers. */
export function mapFinanceSummaryToRag(summary: FinanceSummaryWireData): string {
  return [
    '# Finance Summary',
    '',
    `- **Net Revenue:** ${formatInr(summary.netRevenue)}`,
    `- **Monthly Net Revenue:** ${formatInr(summary.monthlyRevenue)}`,
    `- **Total Refunds:** ${formatInr(summary.totalRefunds)}`,
    `- **Pending Dues:** ${formatInr(summary.pendingAmount)}`,
    `- **GST Collected:** ${formatInr(summary.gstCollected)}`,
    `- **Total Payments:** ${summary.totalPayments}`,
    `- **Overdue Accounts:** ${summary.defaulters.length}`,
  ].join('\n');
}

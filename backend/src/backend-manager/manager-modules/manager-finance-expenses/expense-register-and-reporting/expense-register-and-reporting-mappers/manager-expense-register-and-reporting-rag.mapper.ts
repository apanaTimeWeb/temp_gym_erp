// RESPONSIBILITY: Projects expense list, detail, and stats payloads into Markdown for GET ?format=rag (Rule 117).
// FLOW: QueryController (@RagResponse) -> mapExpense*ToRag -> text/markdown; charset=utf-8.

import type {
  ManagerExpenseListWireData,
  ManagerExpenseStatsWireData,
  ManagerExpenseWireData,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

function formatMinorInr(minor: number): string {
  return `INR ${(minor / 100).toFixed(2)}`;
}

/** Renders a single expense record as concise Markdown. */
export function mapExpenseDetailToRag(expense: ManagerExpenseWireData): string {
  return [
    `# Expense: ${expense.title}`,
    '',
    `- **Category:** ${expense.category}`,
    `- **Amount:** ${formatMinorInr(expense.amount)}`,
    `- **Date:** ${expense.date}`,
    `- **Status:** ${expense.status}`,
    `- **Vendor:** ${expense.vendorName ?? 'Unspecified'}`,
    `- **Payment Mode:** ${expense.paymentMode ?? 'Unspecified'}`,
  ].join('\n');
}

/** Renders paginated expense list as Markdown table. */
export function mapExpenseListToRag(result: { data: ManagerExpenseListWireData } | ManagerExpenseListWireData): string {
  const payload = 'data' in result ? result.data : result;
  if (payload.expenses.length === 0) {
    return '# Expenses\n\nNo expenses matched the selected filters.';
  }
  const rows = payload.expenses.map(
    (e) => `| ${e.date} | ${e.title} | ${e.category} | ${formatMinorInr(e.amount)} | ${e.status} |`,
  );
  return [
    `# Expenses (${payload.total} total, page ${payload.page})`,
    '',
    '| Date | Title | Category | Amount | Status |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
  ].join('\n');
}

/** Renders expense summary statistics as Markdown. */
export function mapExpenseStatsToRag(stats: ManagerExpenseStatsWireData): string {
  return [
    '# Expense Statistics',
    '',
    `- **Total:** ${formatMinorInr(stats.totalAmount)}`,
    `- **Paid (Approved):** ${formatMinorInr(stats.paidAmount)}`,
    `- **Pending:** ${formatMinorInr(stats.pendingAmount)}`,
    `- **This Month:** ${formatMinorInr(stats.thisMonthAmount)}`,
  ].join('\n');
}

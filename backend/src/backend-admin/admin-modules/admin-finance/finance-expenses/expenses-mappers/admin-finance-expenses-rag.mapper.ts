// RESPONSIBILITY: Autonomous safe RAG markdown formatter for expenses GET endpoints (Rules 17, 117).
// FLOW: ResponseInterceptor (?format=rag) -> mapExpensesToRag() -> text/markdown.

import type { ExpensesListData } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

/** Projects paginated expense records into compact markdown bullets without unsafe receipt URLs. */
export function mapExpensesToRag(payload: ExpensesListData): string {
  if (payload.expenses.length === 0) return '# Expenses\n\nNo matching expenses found.';
  const lines = payload.expenses.map(
    (e) =>
      `- **${e.billNumber ?? e.title}** | ${e.category} | ${e.branchName ?? e.branchId} | ${e.amountMinor} ${e.currency} minor | ${e.status} | ${e.date}`,
  );
  return [
    `# Expenses (${payload.total}) — Approved total: ${payload.approvedTotalAmountMinor} ${payload.currency} minor`,
    '',
    ...lines,
  ].join('\n');
}

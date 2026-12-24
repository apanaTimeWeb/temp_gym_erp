// RESPONSIBILITY: Autonomous safe RAG markdown formatter for GET /api/v1/admin/hr/payrolls (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> mapPayrollsToRag() -> text/markdown.

import type { PayrollsListData } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';

export function mapPayrollsToRag(payload: PayrollsListData): string {
  if (payload.payrolls.length === 0) return '# Payrolls\n\nNo matching payroll runs found.';
  const lines = payload.payrolls.map(
    (p) =>
      `- **${p.staff?.name ?? p.staffId}** (${p.month}) | Total: ${p.totalMinor} | Paid: ${p.paidMinor} | Pending: ${p.pendingMinor} ${p.currency} minor | ${p.status}`,
  );
  return [`# Payrolls (${payload.total})`, '', ...lines].join('\n');
}

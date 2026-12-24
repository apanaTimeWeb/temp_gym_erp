// RESPONSIBILITY: Autonomous RAG markdown formatters for staff ledger GET endpoints (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> local rag mapper -> text/markdown.

import type {
  FinanceStaffLedgerSummaryWire,
  LedgerEntryWire,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-types/admin-finance-staff-ledger-management.types';

/** Projects real staff finance summary KPIs into compact markdown. */
export function mapStaffLedgerSummaryToRag(s: FinanceStaffLedgerSummaryWire): string {
  return [
    `# Staff Financial Summary (${s.periodMonth})`,
    '',
    `- Currency: ${s.currency}${s.hasMixedCurrencies ? ' (mixed currencies detected)' : ''}`,
    `- Total Staff: ${s.totalStaff} (Active: ${s.activeStaff})`,
    `- Salary This Month (minor): ${s.totalSalaryThisMonthMinor}`,
    `- Salary Paid (minor): ${s.totalSalaryPaidMinor}`,
    `- Salary Due (minor): ${s.totalSalaryDueMinor}`,
    `- Advance Given (minor): ${s.totalAdvanceGivenMinor}`,
    `- Pending Payments Count: ${s.pendingPaymentsCount}`,
  ].join('\n');
}

/** Projects staff double-entry ledger entries into compact markdown bullets. */
export function mapStaffLedgerEntriesToRag(entries: LedgerEntryWire[]): string {
  if (entries.length === 0) return '# Staff Financial Ledger\n\nNo ledger entries found.';
  const lines = entries.map(
    (e) =>
      `- ${e.date.slice(0, 10)} | **${e.type}** (${e.direction}) | Dr: ${e.debitMinor} | Cr: ${e.creditMinor} | Bal: ${e.balanceMinor} ${e.currency}`,
  );
  return ['# Staff Financial Ledger', '', ...lines].join('\n');
}

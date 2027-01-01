// RESPONSIBILITY: Pure SQL -> wire mappers and RAG Markdown projections for payroll-and-ledger (Rules 34, 53, 82A, 117).
// FLOW: QueryService/Orchestrator/Controller -> pure deterministic transformations.

import { ZERO_DEDUCTIONS } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import {
  mapLedgerEntryTypeLabel,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-domain/manager-payroll-and-ledger.domain';

import type {
  HrSummaryWire,
  LedgerEntryWire,
  LedgerRawRow,
  PayrollRawRow,
  PayrollWire,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';

function toIso(val: Date | string): string {
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? new Date(0).toISOString() : d.toISOString();
}

/** Projects a TENANT_DB.payrolls SQL row into FE payrollSchema shape (honest zero deductions). */
export function toPayrollWire(row: PayrollRawRow): PayrollWire {
  const totalMinor = toNonNegInt(row.total_minor);
  return {
    id: row.id,
    staffId: row.staff_id,
    month: row.period_month,
    amount: totalMinor,
    netPayable: totalMinor,
    paidAmount: toNonNegInt(row.paid_minor),
    pendingAmount: toNonNegInt(row.pending_minor),
    currency: row.currency || 'INR',
    status: row.status,
    ...(row.payment_mode ? { paymentMode: row.payment_mode } : {}),
    ...(row.paid_at ? { paidAt: toIso(row.paid_at) } : {}),
    ...(row.notes ? { notes: row.notes } : {}),
    deductions: { ...ZERO_DEDUCTIONS },
    ...(row.staff_name ? { staff: { name: row.staff_name, role: row.staff_role ?? '' } } : {}),
  };
}

/** Converts chronological immutable ledger_entries rows into FE entries with exact running balance. */
export function toLedgerEntriesWithBalance(rows: LedgerRawRow[]): LedgerEntryWire[] {
  let balance = 0;
  return rows.map((row) => {
    const amount = toNonNegInt(row.amount_minor);
    const credit = row.direction === 'CREDIT' ? amount : 0;
    const debit = row.direction === 'DEBIT' ? amount : 0;
    balance += credit - debit;
    return {
      id: row.id,
      staffId: row.staff_id,
      date: toIso(row.created_at),
      type: mapLedgerEntryTypeLabel(row.entry_type),
      credit,
      debit,
      balance,
      referenceNo: row.reference_id,
      ...(row.narration ? { notes: row.narration } : {}),
      ...(row.payment_method ? { paymentMode: row.payment_method } : {}),
    };
  });
}

/** Renders payroll list for `?format=rag` (minor units). */
export function mapPayrollsToRag(data: { payrolls: PayrollWire[]; total: number }): string {
  const lines = ['# Staff Payrolls (Minor Units)', '', `Total: ${data.total}`, '', '| Month | Staff | Status | Net | Paid | Pending |', '|---|---|---|---:|---:|---:|'];
  for (const p of data.payrolls) {
    lines.push(`| ${p.month} | ${p.staff?.name ?? p.staffId} | ${p.status} | ${p.netPayable} | ${p.paidAmount} | ${p.pendingAmount} |`);
  }
  return lines.join('\n');
}

/** Renders single payroll record for `?format=rag` (minor units). */
export function mapPayrollDetailToRag(p: PayrollWire): string {
  return `# Payroll ${p.month} (Minor Units)\n- Staff: ${p.staff?.name ?? p.staffId}\n- Status: ${p.status}\n- Net Payable: ${p.netPayable}\n- Paid: ${p.paidAmount}\n- Pending: ${p.pendingAmount}`;
}

/** Renders HR summary KPIs for `?format=rag` (minor units). */
export function mapHrSummaryToRag(s: HrSummaryWire): string {
  return [
    '# HR & Payroll Summary (Minor Units)',
    `- Total Staff: ${s.totalStaff} (Active: ${s.activeStaff})`,
    `- Payrolls This Month: ${s.totalPayrollThisMonth} (Paid: ${s.paidCount}, Pending: ${s.pendingPaymentsCount})`,
    `- Salary Total: ${s.totalSalaryThisMonth} | Paid: ${s.totalSalaryPaid} | Due: ${s.totalSalaryDue}`,
    `- Total Advances Given: ${s.totalAdvanceGiven}`,
  ].join('\n');
}

/** Renders staff ledger for `?format=rag` (minor units). */
export function mapLedgerToRag(data: { ledger: LedgerEntryWire[]; total: number }): string {
  const lines = ['# Staff Ledger (Minor Units)', '', `Total Entries: ${data.total}`, '', '| Date | Type | Credit | Debit | Balance |', '|---|---|---:|---:|---:|'];
  for (const e of data.ledger) {
    lines.push(`| ${e.date.slice(0, 10)} | ${e.type} | ${e.credit} | ${e.debit} | ${e.balance} |`);
  }
  return lines.join('\n');
}

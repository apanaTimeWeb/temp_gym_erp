// RESPONSIBILITY: Pure mapper converting raw TENANT_DB payroll rows into Rule 109 PayrollWire DTOs.
// FLOW: ReadRepo/Orchestrator -> mapPayrollRowToWire() -> Controllers.

import { PAYROLL_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';

import type {
  PayrollWire,
  RawPayrollRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';

function toIsoOrNull(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Maps a raw payroll SQL row into a canonical PayrollWire DTO. */
export function mapPayrollRowToWire(row: RawPayrollRow): PayrollWire {
  const totalMinor = Number(row.total_minor ?? 0);
  const paidMinor = Number(row.paid_minor ?? 0);
  const pendingMinor = Number(row.pending_minor ?? Math.max(0, totalMinor - paidMinor));

  return {
    id: row.id,
    staffId: row.staff_id,
    branchId: row.branch_id,
    month: row.period_month,
    amount: totalMinor,
    totalMinor,
    paidAmount: paidMinor,
    paidMinor,
    pendingAmount: pendingMinor,
    pendingMinor,
    currency: row.currency || PAYROLL_LIMITS.DEFAULT_CURRENCY,
    status: row.status,
    paidAt: toIsoOrNull(row.paid_at),
    paymentMode: row.payment_mode,
    notes: row.notes,
    referenceCode: row.reference_code,
    ...(row.staff_name ? { staff: { name: row.staff_name, role: row.staff_role ?? '' } } : {}),
  };
}

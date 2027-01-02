import { z } from 'zod';
import { adminFinancePayrollManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_payroll_management/utils/AdminFinancePayrollManagementApiResponse';
import { ADMIN_FINANCE_PAYROLL_API } from '@/app/frontend_admin/admin_finance/finance_payroll_management/config/admin_finance_payroll_management.url_config';
import type { Staff, Payroll, FinancePayrollSummary } from '@/app/frontend_admin/admin_finance/finance_payroll_management/types/AdminFinancePayrollManagementTypes';
import { staffSchema, payrollSchema, financePayrollSummarySchema } from '@/app/frontend_admin/admin_finance/finance_payroll_management/schemas/AdminFinancePayrollManagementSchemas';

export const payrollCalculationBreakdownSchema = z.object({
  staffId: z.string(),
  month: z.string(),
  currency: z.string(),
  daysInMonth: z.number(),
  baseSalaryMinor: z.number(),
  approvedLeaveDays: z.number(),
  dailyRateMinor: z.number(),
  leaveDeductionMinor: z.number(),
  openAdvanceIds: z.array(z.string()),
  openAdvances: z.array(z.object({ id: z.string(), amountMinor: z.number() })).optional(),
  advanceDeductionMinor: z.number(),
  completedPtSessions: z.number(),
  completedPtValueMinor: z.number(),
  ptCommissionRateBps: z.number(),
  ptCommissionMinor: z.number(),
  netPayableMinor: z.number(),
});

export type PayrollCalculationBreakdown = z.infer<typeof payrollCalculationBreakdownSchema>;

/** API contract client owned by finance_payroll_management; only this capability's verified operations are exposed. */
export const AdminFinancePayrollManagementApi = {
  calculatePayroll: async (staffId: string, month: string, ptCommissionRateBps: number = 0) => {
    const qs = new URLSearchParams({ staffId, month, ptCommissionRateBps: String(ptCommissionRateBps) }).toString();
    return apiFetch<PayrollCalculationBreakdown>(`${ADMIN_FINANCE_PAYROLL_API.payrollCalculate}?${qs}`, {
      method: 'GET',
      dataSchema: payrollCalculationBreakdownSchema,
    });
  },
  fetchStaff: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params ?? {}).toString();
    return apiFetch<{ staff: Staff[]; total: number }>(`${ADMIN_FINANCE_PAYROLL_API.staffBase}${query ? `?${query}` : ''}`, { method: 'GET', dataSchema: z.object({ staff: z.array(staffSchema), total: z.number() }) });
  },
  fetchSummary: async (branchId?: string) => apiFetch<FinancePayrollSummary>(`${ADMIN_FINANCE_PAYROLL_API.summary}${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`, { method: 'GET', dataSchema: financePayrollSummarySchema }),
  fetchPayrolls: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params ?? {}).toString();
    return apiFetch<{ payrolls: Payroll[]; total: number }>(`${ADMIN_FINANCE_PAYROLL_API.payrollsBase}${query ? `?${query}` : ''}`, { method: 'GET', dataSchema: z.object({ payrolls: z.array(payrollSchema), total: z.number() }) });
  },
  createPayroll: async (payload: Partial<Payroll> & { applyDeductions?: boolean; ptCommissionRateBps?: number }, idempotencyKey: string) => {
    // Allowlist strictly matches BE CreatePayrollDto (ValidationPipe forbidNonWhitelisted: true).
    const body: Record<string, unknown> = {};
    if (payload.staffId !== undefined) body.staffId = payload.staffId;
    if (payload.month !== undefined) body.month = payload.month;
    if (payload.amount !== undefined) body.amount = payload.amount;
    if (payload.paidAmount !== undefined) body.paidAmount = payload.paidAmount;
    if (payload.currency !== undefined) body.currency = payload.currency;
    if (payload.paymentMode !== undefined) body.paymentMode = payload.paymentMode;
    if (payload.notes !== undefined) body.notes = payload.notes;
    if (payload.referenceCode !== undefined) body.referenceCode = payload.referenceCode;
    if (payload.applyDeductions !== undefined) body.applyDeductions = payload.applyDeductions;
    if (payload.ptCommissionRateBps !== undefined) body.ptCommissionRateBps = payload.ptCommissionRateBps;
    return apiFetch<Payroll>(ADMIN_FINANCE_PAYROLL_API.payrollsBase, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: payrollSchema,
    });
  },
  updatePayroll: async (id: string, payload: Partial<Payroll>, idempotencyKey: string) => {
    // Allowlist strictly matches BE UpdatePayrollDto (no id/pendingAmount/status/paidAt/staff in PATCH body).
    const body: Record<string, unknown> = {};
    if (payload.staffId !== undefined) body.staffId = payload.staffId;
    if (payload.amount !== undefined) body.amount = payload.amount;
    if (payload.paidAmount !== undefined) body.paidAmount = payload.paidAmount;
    if (payload.paymentMode !== undefined) body.paymentMode = payload.paymentMode;
    if (payload.notes !== undefined) body.notes = payload.notes;
    if (payload.referenceCode !== undefined) body.referenceCode = payload.referenceCode;
    return apiFetch<Payroll>(ADMIN_FINANCE_PAYROLL_API.payrollUpdate(id), {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: payrollSchema,
    });
  },
  reversePayroll: async (id: string, payload: { reason: string; amountMinor?: number }, idempotencyKey: string) => {
    const body: Record<string, unknown> = { reason: payload.reason };
    if (payload.amountMinor !== undefined) body.amountMinor = payload.amountMinor;
    return apiFetch<Payroll>(ADMIN_FINANCE_PAYROLL_API.payrollReverse(id), {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: payrollSchema,
    });
  },
  updateStaff: async (id: string, payload: Partial<Staff>, idempotencyKey: string) => apiFetch<Staff>(ADMIN_FINANCE_PAYROLL_API.staffUpdate(id), { method: 'PATCH', body: JSON.stringify({ ...payload, id }), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: staffSchema }),
} as const;

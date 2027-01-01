import { z } from 'zod';
import { adminFinanceStaffDuesManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/utils/AdminFinanceStaffDuesManagementApiResponse';
import { ADMIN_FINANCE_STAFF_DUES_API } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/config/admin_finance_staff_dues_management.url_config';
import type { Staff, FinanceStaffDuesSummary } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/types/AdminFinanceStaffDuesManagementTypes';
import { staffSchema, financeStaffDuesSummarySchema } from '@/app/frontend_admin/admin_finance/finance_staff_dues_management/schemas/AdminFinanceStaffDuesManagementSchemas';

const PAYMENT_MODE_TO_BE_ENUM: Record<string, string> = {
  cash: 'CASH',
  'bank transfer': 'BANK_TRANSFER',
  bank_transfer: 'BANK_TRANSFER',
  upi: 'UPI',
  cheque: 'CHEQUE',
  'online gateway': 'ONLINE_GATEWAY',
  online_gateway: 'ONLINE_GATEWAY',
};

function normalizeDuePaymentMode(mode: unknown): string | undefined {
  if (typeof mode !== 'string') return undefined;
  const trimmed = mode.trim();
  if (!trimmed) return undefined;
  return PAYMENT_MODE_TO_BE_ENUM[trimmed.toLowerCase()] ?? trimmed.toUpperCase();
}

/** API contract client owned by finance_staff_dues_management; only this capability's verified operations are exposed. */
export const AdminFinanceStaffDuesManagementApi = {
  fetchStaff: async (params?: Record<string, string>) => {
    const query = new URLSearchParams(params ?? {}).toString();
    return apiFetch<{ staff: Staff[]; total: number }>(`${ADMIN_FINANCE_STAFF_DUES_API.staffBase}${query ? `?${query}` : ''}`, { method: 'GET', dataSchema: z.object({ staff: z.array(staffSchema), total: z.number() }) });
  },
  fetchSummary: async (branchId?: string) => apiFetch<FinanceStaffDuesSummary>(`${ADMIN_FINANCE_STAFF_DUES_API.summary}${branchId ? `?branchId=${encodeURIComponent(branchId)}` : ''}`, { method: 'GET', dataSchema: financeStaffDuesSummarySchema }),
  payDue: async (payload: Record<string, unknown>, idempotencyKey: string) => {
    // Allowlist strictly matches BE PayStaffDueDto and maps UI labels to SCREAMING_SNAKE_CASE enum.
    const body: Record<string, unknown> = {};
    if (payload.staffId !== undefined) body.staffId = payload.staffId;
    if (payload.amount !== undefined) body.amount = payload.amount;
    if (payload.currency !== undefined) body.currency = payload.currency;
    const normalizedMode = normalizeDuePaymentMode(payload.paymentMode);
    if (normalizedMode !== undefined) body.paymentMode = normalizedMode;
    if (payload.notes !== undefined) body.notes = payload.notes;
    if (payload.referenceCode !== undefined) body.referenceCode = payload.referenceCode;
    if (payload.date !== undefined) body.date = payload.date;
    return apiFetch<null>(ADMIN_FINANCE_STAFF_DUES_API.duesPay, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: z.null(),
    });
  },
} as const;

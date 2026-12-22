// RESPONSIBILITY: Owns typed API operations for finance_payments; it does not implement the global HTTP transport or backend authorization.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache (admin_finance/finance_payments/api/admin_finance_payments_api.ts)

import { z } from 'zod';
import { ADMIN_FINANCE_PAYMENTS_API } from '@/app/frontend_admin/admin_finance/finance_payments/config/admin_finance_payments.url_config';
import { financeSummarySchema, paymentSchema } from '@/app/frontend_admin/admin_finance/finance_payments/schemas/AdminFinancePaymentsSchemas';
import type { FinanceSummary, Payment } from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsTypes';
import { adminFinancePaymentsApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsApiResponse';

const paymentsListResponseSchema = z.object({
  payments: z.array(paymentSchema),
  total: z.number(),
});

export const AdminFinanceApi = {
  fetchPayments: async (params?: Record<string, string>) => {
    const query = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => query.set(key, value));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch<{ payments: Payment[]; total: number }>(`${ADMIN_FINANCE_PAYMENTS_API.payments}${suffix}`, {
      method: 'GET',
      dataSchema: paymentsListResponseSchema,
    });
  },
  fetchSummary: async (branchId?: string, range?: string, dateRange?: { startDate?: string; endDate?: string }) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (range) params.set('range', range);
    if (dateRange?.startDate) params.set('startDate', dateRange.startDate);
    if (dateRange?.endDate) params.set('endDate', dateRange.endDate);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<FinanceSummary>(`${ADMIN_FINANCE_PAYMENTS_API.summary}${suffix}`, { method: 'GET', dataSchema: financeSummarySchema });
  },
};

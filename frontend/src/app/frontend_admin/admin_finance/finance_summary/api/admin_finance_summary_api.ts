// RESPONSIBILITY: Owns typed API operations for finance_summary; it does not implement the global HTTP transport or backend authorization.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache (admin_finance/finance_summary/api/admin_finance_summary_api.ts)

import { adminFinanceSummaryApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_summary/utils/AdminFinanceSummaryApiResponse';
import { ADMIN_FINANCE_SUMMARY_API } from '@/app/frontend_admin/admin_finance/finance_summary/config/admin_finance_summary.url_config';
import type { Payment, FinanceSummary, Expense } from '@/app/frontend_admin/admin_finance/finance_summary/types/AdminFinanceSummaryTypes';
import { z } from 'zod';
import { paymentSchema, financeSummarySchema, expenseSchema } from '@/app/frontend_admin/admin_finance/finance_summary/schemas/AdminFinanceSummarySchemas';
export const AdminFinanceApi = {
  fetchPayments: async (params?: Record<string, string>) => {
            const query = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => query.set(key, value));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch<{ payments: Payment[]; total: number }>(`${ADMIN_FINANCE_SUMMARY_API.payments}${suffix}`, { method: 'GET', dataSchema: z.object({ payments: z.array(paymentSchema), total: z.number() }) });
        },
  fetchSummary: async (branchId?: string, range?: string, dateRange?: { startDate?: string; endDate?: string }) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (range) params.set('range', range);
    if (dateRange?.startDate) params.set('startDate', dateRange.startDate);
    if (dateRange?.endDate) params.set('endDate', dateRange.endDate);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<FinanceSummary>(`${ADMIN_FINANCE_SUMMARY_API.summary}${suffix}`, { method: 'GET', dataSchema: financeSummarySchema });
  },
  fetchExpenses: async (params?: Record<string, string>) => {
          const query = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => query.set(key, value));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch<{ expenses: Expense[]; total: number; totalAmount: number }>(`${ADMIN_FINANCE_SUMMARY_API.expenses}${suffix}`, { method: 'GET', dataSchema: z.object({ expenses: z.array(expenseSchema), total: z.number(), totalAmount: z.number() }) });
      },
};

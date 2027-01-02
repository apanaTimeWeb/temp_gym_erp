// RESPONSIBILITY: Owns typed API operations for finance_expenses; it does not implement the global HTTP transport or backend authorization.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache (admin_finance/finance_expenses/api/admin_finance_expenses_api.ts)

import { z } from 'zod';
import { ADMIN_FINANCE_EXPENSES_API } from '@/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config';
import { expenseSchema, financeSummarySchema } from '@/app/frontend_admin/admin_finance/finance_expenses/schemas/AdminFinanceExpensesSchemas';
import type { Expense, FinanceSummary } from '@/app/frontend_admin/admin_finance/finance_expenses/types/AdminFinanceExpensesTypes';
import { adminFinanceExpensesApiFetch as apiFetch } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesApiResponse';

const expensesListResponseSchema = z.object({
  expenses: z.array(expenseSchema),
  total: z.number(),
  totalAmount: z.number(),
  totalAmountMinor: z.string().optional(),
  approvedTotalAmountMinor: z.string().optional(),
  currency: z.string().length(3).optional(),
  hasMixedCurrencies: z.boolean().optional(),
});

export interface ExpensesListResponse {
  expenses: Expense[];
  total: number;
  totalAmount: number;
  totalAmountMinor?: string;
  approvedTotalAmountMinor?: string;
  currency?: string;
  hasMixedCurrencies?: boolean;
}

export const expenseDecisionSchema = z.object({ id: z.string(), status: z.string() });

export const AdminFinanceApi = {
  fetchSummary: async (branchId?: string, range?: string, dateRange?: { startDate?: string; endDate?: string }) => {
    const params = new URLSearchParams();
    if (branchId) params.set('branchId', branchId);
    if (range) params.set('range', range);
    if (dateRange?.startDate) params.set('startDate', dateRange.startDate);
    if (dateRange?.endDate) params.set('endDate', dateRange.endDate);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return apiFetch<FinanceSummary>(`${ADMIN_FINANCE_EXPENSES_API.summary}${suffix}`, { method: 'GET', dataSchema: financeSummarySchema });
  },
  fetchExpenses: async (params?: Record<string, string>) => {
    const query = new URLSearchParams();
    Object.entries(params ?? {}).forEach(([key, value]) => query.set(key, value));
    const suffix = query.toString() ? `?${query.toString()}` : '';
    return apiFetch<ExpensesListResponse>(`${ADMIN_FINANCE_EXPENSES_API.expenses}${suffix}`, {
      method: 'GET',
      dataSchema: expensesListResponseSchema,
    });
  },
  decideExpense: async (expenseId: string, action: 'approve' | 'reject', idempotencyKey: string) => {
    const endpoint = action === 'approve'
      ? ADMIN_FINANCE_EXPENSES_API.approve(expenseId)
      : ADMIN_FINANCE_EXPENSES_API.reject(expenseId);
    return apiFetch<z.infer<typeof expenseDecisionSchema>>(endpoint, {
      method: 'PATCH',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify({}),
      dataSchema: expenseDecisionSchema,
    });
  },
};

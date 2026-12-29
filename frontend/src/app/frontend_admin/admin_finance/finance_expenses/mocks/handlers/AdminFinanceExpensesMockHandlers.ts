// RESPONSIBILITY: Owns MSW handlers strictly for the finance_expenses module.
// DATA FLOW: finance_expenses API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { http, HttpResponse } from 'msw';
import { ADMIN_FINANCE_EXPENSES_API } from '@/app/frontend_admin/admin_finance/finance_expenses/config/admin_finance_expenses.url_config';
import { FINANCE_EXPENSE_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesConstants';
import { MOCK_ADMIN_EXPENSES, MOCK_ADMIN_FINANCE_SUMMARY } from '@/app/frontend_admin/admin_finance/finance_expenses/mocks/fixtures/AdminFinanceExpensesMockFixtures';

// Keep mock pagination consistent with the validated, positive-integer API contract.
const normalizeMockPagination = (value: string | null, fallback: number): number => {
  if (value === null) return fallback;
  if (!/^[1-9]\d*$/.test(value)) return fallback;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 && n <= 100 ? n : fallback;
};

const ok = <T>(data: T, message = 'Success') =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });

export const adminFinanceMockHandlers = [
  http.get(`*${ADMIN_FINANCE_EXPENSES_API.summary}`, () => ok(MOCK_ADMIN_FINANCE_SUMMARY)),
  http.get(`*${ADMIN_FINANCE_EXPENSES_API.expenses}`, ({ request }) => {
    const url = new URL(request.url);
    const branchId = url.searchParams.get('branchId');
    const category = url.searchParams.get('category');
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const page = normalizeMockPagination(url.searchParams.get('page'), 1);
    const limit = normalizeMockPagination(url.searchParams.get('limit'), FINANCE_EXPENSE_ITEMS_PER_PAGE);
    const filtered = MOCK_ADMIN_EXPENSES.filter((expense) =>
      (!branchId || branchId === 'all' || expense.branchId === branchId) &&
      (!category || category === 'All' || expense.category.toUpperCase() === category.toUpperCase()) &&
      (!search || `${expense.notes ?? ''} ${expense.vendor ?? ''} ${expense.billNumber ?? ''} ${expense.branchName ?? ''} ${expense.category}`.toLowerCase().includes(search)),
    );
    const totalAmount = filtered.reduce((sum, expense) => sum + expense.amount, 0);
    const approvedTotalAmount = filtered
      .filter((expense) => expense.status?.toUpperCase() === 'APPROVED')
      .reduce((sum, expense) => sum + expense.amount, 0);
    const start = (page - 1) * limit;
    const pageData = filtered.slice(start, start + limit);
    const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
    return HttpResponse.json({
      success: true,
      message: 'Success',
      data: {
        expenses: pageData,
        total: filtered.length,
        totalAmount,
        totalAmountMinor: String(totalAmount),
        approvedTotalAmountMinor: String(approvedTotalAmount),
        currency: 'INR',
        hasMixedCurrencies: false,
      },
      meta: { total: filtered.length, page, limit, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      requestId: globalThis.crypto.randomUUID(),
    });
  }),
];

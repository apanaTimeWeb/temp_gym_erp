// RESPONSIBILITY: Unit tests for finance-expenses service, XSS URL sanitization, mixed-currency BIGINT totals, cache hash, and error handling.
// FLOW: Jest -> createFinanceExpensesHarness() -> controller/service/domain assertions.

import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { CACHE_HEADER_VALUES } from '@/core/constants/http-headers.constants';

import {
  ExpenseCategoryFilter,
  EXPENSES_LIMITS,
  ExpenseStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';
import {
  computeExpenseTotals,
  sanitizeExpenseReceiptUrl,
  toExpenseDateOnly,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-domain/admin-finance-expenses.domain';
import { AdminExpensesListQueryDto } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-dto/admin-finance-expenses-query.dto';
import {
  ExpensesBranchNotFoundException,
  ExpensesInvalidIdException,
  ExpensesQueryFailedException,
  ExpensesUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-exceptions/admin-finance-expenses.exceptions';
import { mapExpensesToRag } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-mappers/admin-finance-expenses-rag.mapper';
import {
  EXPENSES_MOCK_SCENARIOS,
  FIXTURE_ADMIN_USER_ID,
  FIXTURE_BRANCH_ID,
  MOCK_RAW_EXPENSE_ROW,
  MOCK_RAW_UNSAFE_EXPENSE_ROW,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-tests/fixtures/admin-finance-expenses-mock-scenarios';
import { createFinanceExpensesHarness } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-tests/harness/finance-expenses.harness';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: FIXTURE_ADMIN_USER_ID,
  role: UserRole.ADMIN,
  deviceSessionId: 'sess-expenses-test',
  permVersion: 1,
};

describe('AdminFinanceExpensesQueryService & Controller', () => {
  it('sanitizes receipt URLs, formats date-only values, and computes mixed-currency BIGINT totals safely', () => {
    expect(sanitizeExpenseReceiptUrl('https://storage.example.com/a.pdf')).toBe('https://storage.example.com/a.pdf');
    expect(sanitizeExpenseReceiptUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeExpenseReceiptUrl('data:text/html;base64,abc')).toBeNull();
    expect(sanitizeExpenseReceiptUrl('not-a-url')).toBeNull();
    expect(toExpenseDateOnly('2026-12-01T00:00:00.000Z')).toBe('2026-12-01');
    expect(computeExpenseTotals([])).toEqual({
      currency: 'INR',
      hasMixedCurrencies: false,
      totalAmount: 0,
      totalAmountMinor: '0',
      approvedTotalAmountMinor: '0',
    });
    expect(computeExpenseTotals([
      { currency: 'USD', total_minor: '5000', approved_minor: '2000' },
      { currency: 'INR', total_minor: '900000', approved_minor: '600000' },
    ])).toEqual({
      currency: 'INR',
      hasMixedCurrencies: true,
      totalAmount: 900000,
      totalAmountMinor: '900000',
      approvedTotalAmountMinor: '600000',
    });
  });

  it('rejects unauthenticated requests with 401 on both owned GET routes', async () => {
    const h = await createFinanceExpensesHarness();
    await expect(h.controller.fetchExpenses(undefined, {})).rejects.toThrow(ExpensesUnauthenticatedException);
    await expect(h.controller.fetchExpensesRoot(undefined, {})).rejects.toThrow(ExpensesUnauthenticatedException);
  });

  it('maps canonical uppercase categories, strips unsafe receipt URLs, computes APPROVED total, and hashes search key', async () => {
    const h = await createFinanceExpensesHarness();
    h.readRepo.findPaginated.mockResolvedValue({
      rows: [MOCK_RAW_EXPENSE_ROW, MOCK_RAW_UNSAFE_EXPENSE_ROW],
      total: 2,
      currencyTotals: [{ currency: 'INR', total_minor: '17000000', approved_minor: '8500000' }],
    });

    const res = await h.controller.fetchExpenses(ACTOR, {
      branchId: 'all',
      category: ExpenseCategoryFilter.RENT,
      status: ExpenseStatusFilter.ALL,
      search: 'Metro Realty',
      page: 1,
      limit: 8,
    });

    expect(res.data.total).toBe(2);
    expect(res.data.totalAmount).toBe(17000000);
    expect(res.data.approvedTotalAmountMinor).toBe('8500000');
    expect(res.data.expenses[0]?.category).toBe('RENT');
    expect(res.data.expenses[0]?.receiptUrl).toBe('https://storage.example.com/receipts/bill-1201.pdf');
    expect(res.data.expenses[1]?.receiptUrl).toBeNull();
    const cacheKey = h.redisCache.buildKey.mock.calls[0]?.[2] as string;
    expect(cacheKey).not.toContain('Metro Realty');
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(expect.objectContaining({ branchId: undefined, category: ExpenseCategoryFilter.RENT }));
    expect(h.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('serves cached payload directly on HIT', async () => {
    const h = await createFinanceExpensesHarness();
    const cachedResult = {
      data: EXPENSES_MOCK_SCENARIOS.ACTIVE.data,
      meta: { total: 1, page: 1, limit: 8, totalPages: 1, hasNext: false, hasPrev: false },
      message: 'cached',
    };
    h.redisCache.get.mockResolvedValue({ status: CACHE_HEADER_VALUES.HIT, value: cachedResult });
    const res = await h.controller.fetchExpensesRoot(ACTOR, {});
    expect(res).toBe(cachedResult);
    expect(h.readRepo.findPaginated).not.toHaveBeenCalled();
  });

  it('validates branch UUID, returns 404 on foreign/missing branch, and sanitizes DB errors to safe 500', async () => {
    const h = await createFinanceExpensesHarness();
    await expect(h.controller.fetchExpenses(ACTOR, { branchId: 'b1' })).rejects.toThrow(ExpensesInvalidIdException);

    h.readRepo.existsActiveBranch.mockResolvedValueOnce(false);
    await expect(h.controller.fetchExpenses(ACTOR, { branchId: FIXTURE_BRANCH_ID })).rejects.toThrow(ExpensesBranchNotFoundException);

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG password leak'));
    await expect(h.controller.fetchExpenses(ACTOR, {})).rejects.toThrow(ExpensesQueryFailedException);
  });

  it('formats safe RAG markdown projections for active and empty states', () => {
    const md = mapExpensesToRag(EXPENSES_MOCK_SCENARIOS.ACTIVE.data);
    expect(md).toContain('BILL-2026-1201');
    expect(md).toContain('Approved total: 8500000 INR minor');
    expect(mapExpensesToRag(EXPENSES_MOCK_SCENARIOS.EMPTY.data)).toContain('No matching expenses found.');
  });

  it('validates AdminExpensesListQueryDto bounds and enums via class-validator', async () => {
    const validDto = plainToInstance(AdminExpensesListQueryDto, {
      page: EXPENSES_LIMITS.MAX_PAGE,
      limit: EXPENSES_LIMITS.MAX_LIMIT,
      category: ExpenseCategoryFilter.RENT,
      status: ExpenseStatusFilter.APPROVED,
      sortKey: 'amount',
      sortDir: 'asc',
      format: 'rag',
    });
    expect(await validate(validDto)).toHaveLength(0);

    const invalidDto = plainToInstance(AdminExpensesListQueryDto, {
      page: EXPENSES_LIMITS.MAX_PAGE + 1,
      limit: EXPENSES_LIMITS.MAX_LIMIT + 1,
      category: 'Rent',
      status: 'PAID',
      sortKey: 'password',
      sortDir: 'sideways',
      format: 'xml',
    });
    const errors = await validate(invalidDto);
    expect(errors.map((e) => e.property).sort()).toEqual(['category', 'format', 'limit', 'page', 'sortDir', 'sortKey', 'status']);
  });
});

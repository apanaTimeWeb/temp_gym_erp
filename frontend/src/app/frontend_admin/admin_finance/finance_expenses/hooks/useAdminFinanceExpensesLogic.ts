"use client";
// RESPONSIBILITY: Owns Finance Expenses URL filter state and tenant-scoped TanStack Query server-state orchestration.
// DATA FLOW: URL state + tenant scope -> query parameters/query keys -> Admin Finance Expenses API -> Zod-validated response -> UI views.

import { useCallback, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminFinanceApi } from '@/app/frontend_admin/admin_finance/finance_expenses/api/admin_finance_expenses_api';
import { EXPENSE_CATEGORIES, FINANCE_DATE_FILTER_PRESETS, FINANCE_EXPENSE_ITEMS_PER_PAGE, FINANCE_PAYMENT_STATUSES } from '@/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesConstants';
import { ADMIN_FINANCE_QUERY_KEYS } from '@/app/frontend_admin/admin_finance/finance_expenses/constants/AdminFinanceExpensesQueryKeys';
import { useAdminFinanceDebounce } from '@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesDebounce';
import { useAdminFinanceExpensesUrlCommit } from '@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesUrlCommit';
import type { AdminFinanceExpenseUrlParamKey } from '@/app/frontend_admin/admin_finance/finance_expenses/types/AdminFinanceExpensesTypes';
import { isValidAdminFinanceDateRange } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesDateRangeUtils';
import { normalizeAdminFinanceExpensesPage } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesNormalizePage';
import { resolveAdminFinanceExpensesSafeErrorMessage } from '@/app/frontend_admin/admin_finance/finance_expenses/utils/AdminFinanceExpensesSafeError';

/** Prevents leaking stale finance expenses or summary across tenant or user scope changes during refetch. */
export function isSameExpensesTenantScope(
  previousKey: readonly unknown[] | undefined,
  tenantScope: { tenantId: string | null; userId: string | null },
): boolean {
  const scopeSegment = previousKey?.[2];
  if (!scopeSegment || typeof scopeSegment !== 'object') return false;
  const candidate = scopeSegment as { tenantId?: unknown; userId?: unknown };
  return (
    candidate.tenantId === (tenantScope.tenantId ?? 'anonymous') &&
    candidate.userId === (tenantScope.userId ?? 'anonymous')
  );
}

export function useAdminFinanceLogic() {
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }),
    [user?.tenantId, user?.id],
  );
  const { commitUrl, searchParams } = useAdminFinanceExpensesUrlCommit();
  const selectedBranchId = searchParams.get('branchId') || 'all';

  const search = searchParams.get('search') ?? '';
  const requestedStatus = searchParams.get('status') ?? 'All';
  const statusFilter = requestedStatus === 'All' || (FINANCE_PAYMENT_STATUSES as readonly string[]).includes(requestedStatus) ? requestedStatus : 'All';
  const requestedRange = searchParams.get('range') ?? 'this_month';
  const range = (FINANCE_DATE_FILTER_PRESETS as readonly string[]).includes(requestedRange) ? requestedRange : 'this_month';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  const customRangeInvalid = range === 'custom' && !isValidAdminFinanceDateRange(startDate, endDate);
  const summaryDateRange = range === 'custom' ? { startDate, endDate } : undefined;
  const debouncedSearch = useAdminFinanceDebounce(search, 300);

  const requestedExpenseCategory = searchParams.get('expenseCategory') ?? 'All';
  const matchedExpenseCategory = EXPENSE_CATEGORIES.find(
    (category) => category.toUpperCase() === requestedExpenseCategory.toUpperCase(),
  );
  const expenseCategory = matchedExpenseCategory ?? 'All';
  const expensePage = normalizeAdminFinanceExpensesPage(searchParams.get('expensePage'));

  const setUrlParam = useCallback((key: string, value: string | null) => {
    commitUrl((next) => {
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.set('page', '1');
    });
  }, [commitUrl]);

  const setExpenseUrlParam = useCallback((key: AdminFinanceExpenseUrlParamKey, value: string | null) => {
    commitUrl((next) => {
      if (value) next.set(key, value);
      else next.delete(key);
      if (key === 'expenseCategory') next.set('expensePage', '1');
    });
  }, [commitUrl]);

  const setSearch = useCallback((value: string) => setUrlParam('search', value || null), [setUrlParam]);
  const setStatusFilter = useCallback((value: string) => setUrlParam('status', value === 'All' ? null : value), [setUrlParam]);
  const setRange = useCallback((value: string) => setUrlParam('range', value === 'this_month' ? null : value), [setUrlParam]);
  const setExpenseCategory = useCallback((value: string) => setExpenseUrlParam('expenseCategory', value === 'All' ? null : value), [setExpenseUrlParam]);
  const setExpensePage = useCallback((value: number) => setExpenseUrlParam('expensePage', String(normalizeAdminFinanceExpensesPage(value))), [setExpenseUrlParam]);

  const summaryQuery = useQuery({
    queryKey: ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, 'summary', selectedBranchId, range, startDate, endDate),
    queryFn: () => AdminFinanceApi.fetchSummary(selectedBranchId, range, summaryDateRange),
    enabled: !customRangeInvalid,
    placeholderData: (previousData, previousQuery) =>
      isSameExpensesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const expenseParams = {
    branchId: selectedBranchId,
    page: String(expensePage),
    limit: String(FINANCE_EXPENSE_ITEMS_PER_PAGE),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(expenseCategory !== 'All' ? { category: expenseCategory.toUpperCase() } : {}),
  };

  const expensesQuery = useQuery({
    queryKey: ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, 'expenses', expenseParams),
    queryFn: () => AdminFinanceApi.fetchExpenses(expenseParams),
    placeholderData: (previousData, previousQuery) =>
      isSameExpensesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const expenseTotal = expensesQuery.data?.data?.total;
  // EFFECT: Clamps URL pagination back within the server-reported page bounds after filtered total shrinks.
  useEffect(() => {
    if (expensesQuery.status !== 'success' || expensesQuery.isFetching || expenseTotal === undefined) return;
    const lastPage = Math.max(1, Math.ceil(expenseTotal / FINANCE_EXPENSE_ITEMS_PER_PAGE));
    if (expensePage > lastPage) setExpensePage(lastPage);
  }, [expensePage, expenseTotal, expensesQuery.isFetching, expensesQuery.status, setExpensePage]);

  const isError = expensesQuery.isError || summaryQuery.isError;
  const loadAll = useCallback(async () => {
    const refetches: Array<Promise<unknown>> = [expensesQuery.refetch()];
    if (!customRangeInvalid) refetches.push(summaryQuery.refetch());
    await Promise.all(refetches);
  }, [customRangeInvalid, expensesQuery, summaryQuery]);

  return {
    expenses: expensesQuery.data?.data?.expenses ?? [],
    totalExpenses: expensesQuery.data?.data?.total ?? 0,
    totalExpenseAmount: expensesQuery.data?.data?.totalAmount ?? 0,
    expensesCurrency: expensesQuery.data?.data?.currency,
    hasMixedCurrencies: Boolean(expensesQuery.data?.data?.hasMixedCurrencies),
    expenseCategory, expensePage,
    summary: summaryQuery.data?.data ?? null,
    status: expensesQuery.status,
    summaryStatus: customRangeInvalid ? 'error' : summaryQuery.status,
    summaryError: summaryQuery.error,
    expensesStatus: expensesQuery.status,
    expensesError: expensesQuery.error,
    isError,
    error: customRangeInvalid
      ? t('finance.AdminFinanceDateFilterDropdown.customRangeInvalid')
      : isError
        ? resolveAdminFinanceExpensesSafeErrorMessage(expensesQuery.error ?? summaryQuery.error, t('finance.AdminFinanceLogic.genericError'))
        : '',
    loadAll, search, setSearch, statusFilter, setStatusFilter, range, setRange, setExpenseCategory, setExpensePage,
  };
}

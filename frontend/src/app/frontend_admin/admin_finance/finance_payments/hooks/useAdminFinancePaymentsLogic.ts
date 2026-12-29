"use client";
// RESPONSIBILITY: Owns Finance Payments URL filter state and tenant-scoped TanStack Query server-state orchestration.
// DATA FLOW: URL state + tenant scope -> query parameters/query keys -> Admin Finance Payments API -> Zod-validated response -> UI views.

import { useCallback, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminFinanceApi } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import { FINANCE_DATE_FILTER_PRESETS, FINANCE_ITEMS_PER_PAGE, FINANCE_PAYMENT_METHODS, FINANCE_PAYMENT_STATUSES } from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsConstants';
import { ADMIN_FINANCE_QUERY_KEYS, type AdminFinancePaymentsQueryTenantScope } from '@/app/frontend_admin/admin_finance/finance_payments/constants/AdminFinancePaymentsQueryKeys';
import { useAdminFinanceDebounce } from '@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsDebounce';
import { useAdminFinancePaymentsUrlCommit } from '@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsUrlCommit';
import { isValidAdminFinanceDateRange } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsDateRangeUtils';
import { normalizeAdminFinancePaymentsPage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsNormalizePage';
import { getSafeAdminFinancePaymentsErrorMessage } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsSafeError';

export function isSamePaymentsTenantScope(
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: AdminFinancePaymentsQueryTenantScope,
): boolean {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 3) return false;
  const candidate = previousQueryKey[2];
  if (!candidate || typeof candidate !== 'object') return false;
  const prev = candidate as { tenantId?: unknown; userId?: unknown };
  return (
    prev.tenantId === (currentScope.tenantId ?? 'anonymous') &&
    prev.userId === (currentScope.userId ?? 'anonymous')
  );
}

export function useAdminFinanceLogic() {
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminFinancePaymentsQueryTenantScope>(
    () => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null }),
    [user?.tenantId, user?.id],
  );
  const { commitUrl, searchParams } = useAdminFinancePaymentsUrlCommit();
  const selectedBranchId = searchParams.get('branchId') || 'all';

  const search = searchParams.get('search') ?? '';
  const requestedMethod = searchParams.get('method') ?? 'All';
  const methodFilter = requestedMethod === 'All' || (FINANCE_PAYMENT_METHODS as readonly string[]).includes(requestedMethod) ? requestedMethod : 'All';
  const requestedStatus = searchParams.get('status') ?? 'All';
  const statusFilter = requestedStatus === 'All' || (FINANCE_PAYMENT_STATUSES as readonly string[]).includes(requestedStatus) ? requestedStatus : 'All';
  const currentPage = normalizeAdminFinancePaymentsPage(searchParams.get('page'));
  const requestedRange = searchParams.get('range') ?? 'this_month';
  const range = (FINANCE_DATE_FILTER_PRESETS as readonly string[]).includes(requestedRange) ? requestedRange : 'this_month';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';
  const customRangeInvalid = range === 'custom' && !isValidAdminFinanceDateRange(startDate, endDate);
  const summaryDateRange = range === 'custom' ? { startDate, endDate } : undefined;
  const debouncedSearch = useAdminFinanceDebounce(search, 300);

  const setUrlParam = useCallback((key: string, value: string | null) => {
    commitUrl((next) => {
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== 'page') next.set('page', '1');
    });
  }, [commitUrl]);

  const setSearch = useCallback((value: string) => setUrlParam('search', value || null), [setUrlParam]);
  const setCurrentPage = useCallback((value: number) => setUrlParam('page', String(normalizeAdminFinancePaymentsPage(value))), [setUrlParam]);
  const setMethodFilter = useCallback((value: string) => setUrlParam('method', value === 'All' ? null : value), [setUrlParam]);
  const setStatusFilter = useCallback((value: string) => setUrlParam('status', value === 'All' ? null : value), [setUrlParam]);
  const setRange = useCallback((value: string) => setUrlParam('range', value === 'this_month' ? null : value), [setUrlParam]);

  const mapMethodToApi = (method: string): string => {
    const upper = method.toUpperCase();
    if (upper === 'NETBANKING') return 'BANK_TRANSFER';
    return upper;
  };

  const queryParams = {
    limit: String(FINANCE_ITEMS_PER_PAGE),
    page: String(currentPage),
    branchId: selectedBranchId,
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(methodFilter !== 'All' ? { method: mapMethodToApi(methodFilter) } : {}),
    ...(statusFilter !== 'All' ? { status: statusFilter.toUpperCase() } : {}),
  };

  const paymentsQuery = useQuery({
    queryKey: ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, 'payments', queryParams),
    queryFn: () => AdminFinanceApi.fetchPayments(queryParams),
    placeholderData: (previousData, previousQuery) =>
      isSamePaymentsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const summaryQuery = useQuery({
    queryKey: ADMIN_FINANCE_QUERY_KEYS.scopedKey(tenantScope, 'summary', selectedBranchId, range, startDate, endDate),
    queryFn: () => AdminFinanceApi.fetchSummary(selectedBranchId, range, summaryDateRange),
    enabled: !customRangeInvalid,
    placeholderData: (previousData, previousQuery) =>
      isSamePaymentsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const isError = paymentsQuery.isError || summaryQuery.isError;
  const loadAll = useCallback(async () => {
    const refetches: Array<Promise<unknown>> = [paymentsQuery.refetch()];
    if (!customRangeInvalid) refetches.push(summaryQuery.refetch());
    await Promise.all(refetches);
  }, [customRangeInvalid, paymentsQuery, summaryQuery]);

  const fallbackError = t('finance.AdminFinanceLogic.genericError');
  const displayError = customRangeInvalid
    ? t('finance.AdminFinanceDateFilterDropdown.customRangeInvalid')
    : isError
      ? getSafeAdminFinancePaymentsErrorMessage(paymentsQuery.error ?? summaryQuery.error, fallbackError)
      : '';

  return {
    payments: paymentsQuery.data?.data?.payments ?? [],
    totalPayments: paymentsQuery.data?.data?.total ?? 0,
    summary: summaryQuery.data?.data ?? null,
    status: paymentsQuery.status,
    paymentsStatus: paymentsQuery.status,
    paymentsError: paymentsQuery.error,
    summaryStatus: customRangeInvalid ? 'error' : summaryQuery.status,
    summaryError: summaryQuery.error,
    isError,
    error: displayError,
    loadAll, search, setSearch, currentPage, setCurrentPage, methodFilter, setMethodFilter, statusFilter, setStatusFilter, range, setRange,
  };
}

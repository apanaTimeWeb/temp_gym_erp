'use client';
// DATA FLOW: Owning feature API/query/store state → useSuperadminBillingInvoicesManagementPage → consuming feature component.
import { useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { useUrlState } from '@/hooks/useUrlState';
import { usePermissions } from '@/lib/usePermissions';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.query_keys';
import { SUPERADMIN_BILLING_INVOICES_DATE_FILTER_OPTIONS, SUPERADMIN_INVOICE_DEFAULT_DATE_RANGE, SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import { useSuperadminBillingInvoicesManagementManualPayment } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementManualPayment';
import { useSuperadminBillingInvoicesManagementSearchDebounce } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementSearchDebounce';
import { createSuperadminBillingInvoicesManagementFormApiError, sanitizeSuperadminBillingInvoicesMessage } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';
import { calculateSuperadminInvoiceMetrics } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementMetrics';
import { normalizePositiveSafeInteger } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementQueryUtils';

/** Owns URL filter state, scoped invoice/tenant queries, derived metrics, and UI-facing actions. */
export function useSuperadminBillingInvoicesManagementPage() {
  const t = useTranslations('superadmin_billing_invoices');
  const { user } = usePermissions();
  const scope = useMemo(() => ({ tenantId: user?.tenantId, userId: user?.id }), [user?.tenantId, user?.id]);
  const { getParam, setParam, setParams } = useUrlState();
  const startDate = getParam('startDate', '');
  const endDate = getParam('endDate', '');
  const rawRange = getParam('range', SUPERADMIN_INVOICE_DEFAULT_DATE_RANGE);
  const range = SUPERADMIN_BILLING_INVOICES_DATE_FILTER_OPTIONS.some((opt) => opt.value === rawRange)
    ? rawRange
    : SUPERADMIN_INVOICE_DEFAULT_DATE_RANGE;
  const committedSearch = getParam('search', '');
  const { search, setSearch } = useSuperadminBillingInvoicesManagementSearchDebounce(committedSearch, setParams);
  const statusFilter = getParam('statusFilter', '') || getParam('status', '');
  const currentPage = normalizePositiveSafeInteger(getParam('page', '1'), 1);
  const pageLimit = normalizePositiveSafeInteger(getParam('limit', String(SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE)), SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE);

  const setStatusFilter = (value: string | null) => {
    setParams({
      statusFilter: value ?? '',
      ...(getParam('status', '') ? { status: '' } : {}),
      page: '1',
    });
  };
  const setPage = (page: number) => setParam('page', String(page));
  const setPageSize = (size: number) => { setParams({ limit: String(size), page: '1' }); };

  const [showAddModal, setShowAddModal] = useState(false);
  const [gymSearchTerm, setGymSearchTerm] = useState('');
  const [isGymDropdownOpen, setIsGymDropdownOpen] = useState(false);
  const [selectedGymId, setSelectedGymId] = useState('');

  const queryParams = useMemo(() => {
    const params: Record<string, string> = { range, page: String(currentPage), limit: String(pageLimit) };
    if (committedSearch) params.search = committedSearch;
    if (statusFilter) params.status = statusFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return params;
  }, [committedSearch, statusFilter, startDate, endDate, range, currentPage, pageLimit]);

  const { data: invoicesRes, isPending, isError, error: queryError, refetch: retryInvoices } = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedList(scope, queryParams),
    placeholderData: (previousData, previousQuery) => {
      const prevScope = previousQuery?.queryKey?.[1] as { tenantId?: string; userId?: string } | undefined;
      if (prevScope?.tenantId !== (scope.tenantId ?? 'global') || prevScope?.userId !== (scope.userId ?? 'anonymous')) return undefined;
      return previousData;
    },
    queryFn: async () => {
      const response = await invoicesApi.fetchInvoices(queryParams);
      if (!response.success) throw createSuperadminBillingInvoicesManagementFormApiError(response, t('ui.invoice_list_error_retry'));
      return response;
    },
  });
  const { data: tenantsRes } = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.scopedTenants(scope),
    queryFn: async () => {
      const response = await invoicesApi.fetchTenants();
      if (!response.success) throw createSuperadminBillingInvoicesManagementFormApiError(response, t('ui.invoice_list_error_retry'));
      return response;
    },
  });

  const invoices = useMemo(() => invoicesRes?.data ?? [], [invoicesRes?.data]);
  const tenants = useMemo(() => tenantsRes?.data ?? [], [tenantsRes?.data]);
  const total = invoicesRes?.meta?.total ?? invoices.length;
  const isDomainError = queryError instanceof Error && queryError.name === 'SuperadminBillingInvoicesManagementFormApiError';
  const error = queryError
    ? isDomainError
      ? sanitizeSuperadminBillingInvoicesMessage(queryError.message, (queryError as { statusCode?: number }).statusCode, t('ui.invoice_list_error_retry'))
      : t('ui.invoice_list_error_retry')
    : null;
  const filteredTenantsForDropdown = useMemo(
    () => tenants.filter((tenant) => (tenant.name ?? '').toLowerCase().includes(gymSearchTerm.toLowerCase())),
    [tenants, gymSearchTerm],
  );
  const selectedGym = tenants.find((tenant) => tenant.id === selectedGymId);
  const { totalsByCurrency, overdueCount } = useMemo(() => calculateSuperadminInvoiceMetrics(invoices), [invoices]);
  const { isLoggingPayment, handleLogManualPayment } = useSuperadminBillingInvoicesManagementManualPayment();

  const handleLogManualPaymentAndResetSelection = async (
    gymId: string,
    amount: number,
    planName: string,
    details?: { paymentMethod?: string; referenceNumber?: string; paymentDate?: string; notes?: string },
  ) => {
    const completed = details !== undefined
      ? await handleLogManualPayment(gymId, amount, planName, details)
      : await handleLogManualPayment(gymId, amount, planName);
    if (completed) setSelectedGymId('');
    return completed;
  };

  const handleSelectGym = (id: string) => { setSelectedGymId(id); setIsGymDropdownOpen(false); setGymSearchTerm(''); };

  return {
    isPending, isError, isDomainError, error, retryInvoices, invoices,
    filteredInvoices: invoices, filteredTenantsForDropdown, selectedGym, totalsByCurrency,
    search, setSearch, showAddModal, setShowAddModal, gymSearchTerm, setGymSearchTerm,
    isGymDropdownOpen, setIsGymDropdownOpen, isLoggingPayment, handleSelectGym,
    statusFilter, setStatusFilter, startDate, endDate, overdueCount,
    handleLogManualPayment: handleLogManualPaymentAndResetSelection,
    currentPage, pageLimit, setPage, setPageSize, total,
  };
}

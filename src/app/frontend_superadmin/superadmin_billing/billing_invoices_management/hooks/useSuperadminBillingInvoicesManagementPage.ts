'use client';
// DATA FLOW: Owning feature API/query/store state → useSuperadminBillingInvoicesManagementPage → consuming feature component.


import { useMemo, useState } from 'react';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useUrlState } from '@/hooks/useUrlState';

import { invoicesApi } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.api';
import { SUPERADMIN_BILLING_INVOICES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/api/superadmin_billing_invoices_management.query_keys';
import { SUPERADMIN_INVOICE_DEFAULT_DATE_RANGE, SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/constants/superadmin_billing_invoices_management.constants';
import { useSuperadminBillingInvoicesManagementManualPayment } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementManualPayment';
import { useSuperadminBillingInvoicesManagementSearchDebounce } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/hooks/useSuperadminBillingInvoicesManagementSearchDebounce';
import { createSuperadminBillingInvoicesManagementFormApiError } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementFormApiErrors';
import { calculateSuperadminInvoiceMetrics } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementMetrics';
import { normalizePositiveSafeInteger } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices_management/utils/SuperadminBillingInvoicesManagementQueryUtils';

/**
 * @description Owns URL filter state, invoice and tenant queries, derived metrics, and the UI-facing action contract.
 * @dependencies Uses only the Invoices module query registry, API clients, URL-state infrastructure, and dedicated mutation hook.
 * @edge-case Server-side filtering/pagination stays authoritative; local tenant search is only for narrowing the dropdown options.
 */
export function useSuperadminBillingInvoicesManagementPage() {
  const { getParam, setParam } = useUrlState();
  const startDate = getParam('startDate', '');
  const endDate = getParam('endDate', '');
  const range = getParam('range', SUPERADMIN_INVOICE_DEFAULT_DATE_RANGE);
  const committedSearch = getParam('search', '');
  const { search, setSearch } = useSuperadminBillingInvoicesManagementSearchDebounce(committedSearch, setParam);
  const statusFilter = getParam('statusFilter', '');
  const currentPage = normalizePositiveSafeInteger(getParam('page', '1'), 1);
  const pageLimit = normalizePositiveSafeInteger(getParam('limit', String(SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE)), SUPERADMIN_INVOICES_DEFAULT_PAGE_SIZE);

  const setStatusFilter = (value: string | null) => {
    setParam('statusFilter', value ?? '');
    setParam('page', '1');
  };
  const setPage = (page: number) => setParam('page', String(page));
  const setPageSize = (size: number) => {
    setParam('limit', String(size));
    setParam('page', '1');
  };

  const [showAddModal, setShowAddModal] = useState(false);
  const [gymSearchTerm, setGymSearchTerm] = useState('');
  const [isGymDropdownOpen, setIsGymDropdownOpen] = useState(false);
  const [selectedGymId, setSelectedGymId] = useState('');

  const queryParams = useMemo(() => {
    const params: Record<string, string> = {};
    if (committedSearch) params.search = committedSearch;
    if (statusFilter) params.status = statusFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    params.range = range;
    params.page = String(currentPage);
    params.limit = String(pageLimit);
    return params;
  }, [committedSearch, statusFilter, startDate, endDate, range, currentPage, pageLimit]);

  const { data: invoicesRes, isPending, isError, error: queryError, refetch: retryInvoices } = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.list(queryParams),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await invoicesApi.fetchInvoices(queryParams);
      if (!response.success) throw createSuperadminBillingInvoicesManagementFormApiError(response);
      return response;
    },
  });
  const { data: tenantsRes } = useQuery({
    queryKey: SUPERADMIN_BILLING_INVOICES_QUERY_KEYS.tenants,
    queryFn: async () => {
      const response = await invoicesApi.fetchTenants();
      if (!response.success) throw createSuperadminBillingInvoicesManagementFormApiError(response);
      return response;
    },
  });

  const invoices = useMemo(() => invoicesRes?.data ?? [], [invoicesRes?.data]);
  const tenants = useMemo(() => tenantsRes?.data ?? [], [tenantsRes?.data]);
  const filteredInvoices = invoices;
  const total = invoicesRes?.meta?.total ?? invoices.length;
  const isDomainError = queryError instanceof Error && queryError.name === 'SuperadminBillingInvoicesManagementFormApiError';
  const error = queryError ? (queryError instanceof Error ? queryError.message : String(queryError)) : null;
  const filteredTenantsForDropdown = useMemo(
    () => tenants.filter((tenant) => (tenant.name ?? '').toLowerCase().includes(gymSearchTerm.toLowerCase())),
    [tenants, gymSearchTerm],
  );
  const selectedGym = tenants.find((tenant) => tenant.id === selectedGymId);
  const { totalsByCurrency, overdueCount } = useMemo(
    () => calculateSuperadminInvoiceMetrics(invoices),
    [invoices],
  );
  const { isLoggingPayment, handleLogManualPayment } = useSuperadminBillingInvoicesManagementManualPayment();

  const handleLogManualPaymentAndResetSelection = async (
    gymId: string,
    amount: number,
    planName: string,
    details?: { paymentMethod?: string; referenceNumber?: string; paymentDate?: string; notes?: string }
  ) => {
    const completed = details !== undefined
      ? await handleLogManualPayment(gymId, amount, planName, details)
      : await handleLogManualPayment(gymId, amount, planName);
    if (completed) setSelectedGymId('');
    return completed;
  };

  const handleSelectGym = (id: string) => {
    setSelectedGymId(id);
    setIsGymDropdownOpen(false);
    setGymSearchTerm('');
  };

  return {
    isPending,
    isError,
    isDomainError,
    error,
    retryInvoices,
    invoices,
    filteredInvoices,
    filteredTenantsForDropdown,
    selectedGym,
    totalsByCurrency,
    search,
    setSearch,
    showAddModal,
    setShowAddModal,
    gymSearchTerm,
    setGymSearchTerm,
    isGymDropdownOpen,
    setIsGymDropdownOpen,
    isLoggingPayment,
    handleSelectGym,
    statusFilter,
    setStatusFilter,
    startDate,
    endDate,
    overdueCount,
    handleLogManualPayment: handleLogManualPaymentAndResetSelection,
    currentPage,
    pageLimit,
    setPage,
    setPageSize,
    total,
  };
}

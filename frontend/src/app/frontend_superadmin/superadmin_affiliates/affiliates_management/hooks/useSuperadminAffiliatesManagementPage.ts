'use client';
// RESPONSIBILITY: Encapsulates URL-synced filters, pagination, modal state, RHF form, and mutations for Affiliates Management.
// DATA FLOW: URL search params & affiliatesApi → useSuperadminAffiliatesManagementPage → SuperadminAffiliatesManagementMain.

import { useCallback, useMemo, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useUrlState } from '@/hooks/useUrlState';

import { SUPERADMIN_AFFILIATE_ALL_FILTER } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';
import { useSuperadminAffiliatesManagementMutations } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementMutations';
import { useSuperadminAffiliatesManagementPageQueries } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementPageQueries';
import { AffiliateSchema } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/schemas/superadmin_affiliates_management_types.schemas';
import { normalizeSuperadminAffiliatesUrlState } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementQueryUtils';

import type { Affiliate, AffiliateFormData, AffiliateStatusFilter } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management.types';

const DEFAULT_FORM_VALUES: AffiliateFormData = {
  name: '',
  email: '',
  referralCode: '',
  commissionRate: 10,
  payoutDetails: '',
};

/** Coordinates server queries, URL-synced filters/pagination, modal state, and RHF v7 form submission. */
export const useSuperadminAffiliatesManagementPage = () => {
  const { getParam, setParam } = useUrlState();
  const searchQuery = getParam('search', '');
  const { statusFilter, startDate, endDate, currentPage, pageLimit } = normalizeSuperadminAffiliatesUrlState({
    status: getParam('status', SUPERADMIN_AFFILIATE_ALL_FILTER),
    startDate: getParam('startDate', ''),
    endDate: getParam('endDate', ''),
    page: getParam('page', '1'),
    limit: getParam('limit', '10'),
  });
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 300);

  const setSearchQuery = useCallback((val: string) => { setParam('search', val); setParam('page', '1'); }, [setParam]);
  const setStatusFilter = useCallback((val: AffiliateStatusFilter) => { setParam('status', val); setParam('page', '1'); }, [setParam]);
  const setStartDate = useCallback((val: string) => { setParam('startDate', val); setParam('page', '1'); }, [setParam]);
  const setEndDate = useCallback((val: string) => { setParam('endDate', val); setParam('page', '1'); }, [setParam]);
  const setPage = useCallback((page: number) => setParam('page', String(page)), [setParam]);
  const setPageLimit = useCallback((limit: number) => { setParam('limit', String(limit)); setParam('page', '1'); }, [setParam]);

  const { affiliates, total, totalPages, status, isError, retryAffiliates } =
    useSuperadminAffiliatesManagementPageQueries({
      searchQuery: debouncedSearchQuery,
      statusFilter,
      startDate,
      endDate,
      currentPage,
      pageLimit,
    });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAffiliate, setEditingAffiliate] = useState<Affiliate | null>(null);
  const form = useForm<AffiliateFormData>({ resolver: zodResolver(AffiliateSchema), defaultValues: DEFAULT_FORM_VALUES });

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setEditingAffiliate(null);
    form.reset(DEFAULT_FORM_VALUES);
  }, [form]);

  const {
    isMutating,
    handleAddAffiliate,
    handleEditAffiliate,
    handleToggleAffiliateStatus,
    handleDeleteAffiliate,
    handlePayCommission,
  } = useSuperadminAffiliatesManagementMutations(setIsModalOpen, setEditingAffiliate, form, editingAffiliate);

  const openEditModal = useCallback((affiliate: Affiliate) => {
    setEditingAffiliate(affiliate);
    form.reset({
      name: affiliate.name,
      email: affiliate.email,
      referralCode: affiliate.referralCode,
      commissionRate: affiliate.commissionRate ?? 10,
      // Keep blank on edit so masked server values (****XXXX) never overwrite encrypted bank details.
      payoutDetails: '',
    });
    setIsModalOpen(true);
  }, [form]);

  const primaryCurrency = affiliates[0]?.currency || 'INR';
  const hasMixedCurrencies = affiliates.some((a) => (a.currency || 'INR') !== primaryCurrency);
  const totalCommission = useMemo(
    () =>
      hasMixedCurrencies
        ? Number.NaN
        : affiliates.reduce((sum, a) => sum + a.commissionEarned, 0),
    [affiliates, hasMixedCurrencies],
  );

  return {
    status,
    isError,
    retryAffiliates: () => void retryAffiliates(),
    affiliates,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isModalOpen,
    setIsModalOpen,
    handleCloseModal,
    form,
    handleAddAffiliate,
    handleEditAffiliate,
    handleToggleAffiliateStatus,
    handleDeleteAffiliate,
    handlePayCommission,
    openEditModal,
    editingAffiliate,
    setEditingAffiliate,
    isMutating,
    totalAffiliates: total,
    totalCommission,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    currentPage,
    pageLimit,
    setPageLimit,
    totalPages,
    setPage,
  };
};

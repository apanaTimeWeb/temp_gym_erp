"use client";
// RESPONSIBILITY: Custom hook encapsulating all business logic for the Coupons module.
// DATA FLOW: AdminCouponsMain → useAdminCouponsLogic → AdminCouponsApi

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { format } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { normalizeAdminBillingCouponsManagementUrlPage } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementUrlPage';
import { COUPON_DATE_RANGE_OPTIONS, COUPON_STATUS, COUPON_STATUS_OPTIONS, COUPONS_ITEMS_PER_PAGE, EMPTY_COUPON_FORM } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementConstants';
import { ADMIN_COUPONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementQueryKeys';
import { adminBillingCouponsManagementWriteIntent } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementWriteIntent';
import { AdminCouponsApi } from '@/app/frontend_admin/admin_billing/billing_coupons_management/api/admin_billing_coupons_management_api';
import { useAdminCouponsStore } from '@/app/frontend_admin/admin_billing/billing_coupons_management/state/useAdminBillingCouponsManagementStore';
import { useAdminNavigationLayoutUrlQuerySync } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementUrlQuerySync';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementConfirm';
import type { AdminCouponsQueryTenantScope, Coupon, CouponFormValues } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';
import { adminCouponToggleIntent } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementToggleIntent';
import { useAdminCouponsMutations } from '@/app/frontend_admin/admin_billing/billing_coupons_management/hooks/useAdminBillingCouponsManagementMutations';
import { buildAdminCouponWritePayload, mapAdminCouponToFormValues } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementPayload';

/** @description useAdminCouponsLogic: Custom hook encapsulating all business logic for the Coupons module. */
export function useAdminCouponsLogic() {
  const { user } = usePermissions();
  const tenantScope: AdminCouponsQueryTenantScope = useMemo(() => ({ tenantId: user?.tenantId, userId: user?.id }), [user?.id, user?.tenantId]);
  const normalizedScopeKey = `${tenantScope.tenantId ?? 'anonymous'}::${tenantScope.userId ?? 'anonymous'}`;
  const lastWriteIntentIdRef = useRef<string | null>(null);
  const { confirm } = useAdminNavigationLayoutConfirm();
  const t = useTranslations();
  const searchParams = useSearchParams();
  const startDate = searchParams.get('startDate') || undefined;
  const endDate = searchParams.get('endDate') || undefined;
  const { showModal, setShowModal, editId, setEditId, form, setForm, search, statusFilter, currentPage, setCurrentPage, dateRange, setDateRange } = useAdminCouponsStore();
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timeoutId);
  }, [search]);
  useAdminNavigationLayoutUrlQuerySync([
    { key: 'search', value: search, defaultValue: '', setValue: (val) => useAdminCouponsStore.getState().setSearch(typeof val === 'string' ? val : '') },
    { key: 'status', value: statusFilter, defaultValue: 'all', setValue: (val) => { if (typeof val === 'string' && COUPON_STATUS_OPTIONS.some((option) => option.value === val)) useAdminCouponsStore.getState().setStatusFilter(val); } },
    { key: 'dateRange', value: dateRange, defaultValue: 'all_time', setValue: (val) => { if (typeof val === 'string' && COUPON_DATE_RANGE_OPTIONS.some((option) => option.value === val)) useAdminCouponsStore.getState().setDateRange(val); } },
    { key: 'page', value: currentPage, defaultValue: 1, setValue: (value) => setCurrentPage(normalizeAdminBillingCouponsManagementUrlPage(value)) },
  ]);

  const branchReferencesQuery = useQuery({ queryKey: ADMIN_COUPONS_QUERY_KEYS.branchReferences(tenantScope), queryFn: async () => (await AdminCouponsApi.fetchBranchReferences()).data, enabled: showModal, staleTime: 1000 * 60 * 5 });
  const couponsQuery = useQuery({
    queryKey: ADMIN_COUPONS_QUERY_KEYS.list(tenantScope, [debouncedSearch, statusFilter, dateRange, startDate, endDate, currentPage]),
    queryFn: () => AdminCouponsApi.fetchCoupons({ page: currentPage, limit: COUPONS_ITEMS_PER_PAGE, search: debouncedSearch || undefined, status: statusFilter !== 'all' ? statusFilter as Coupon['status'] : undefined, dateRange, startDate, endDate }),
    placeholderData: (previousData, previousQuery) => {
      const prevScope = previousQuery?.queryKey?.[2] as { tenantId?: string; userId?: string } | undefined;
      const prevKey = `${prevScope?.tenantId ?? 'anonymous'}::${prevScope?.userId ?? 'anonymous'}`;
      return prevKey === normalizedScopeKey ? previousData : undefined;
    },
    staleTime: 1000 * 60 * 2,
  });
  const kpisQuery = useQuery({ queryKey: ADMIN_COUPONS_QUERY_KEYS.kpis(tenantScope), queryFn: async () => (await AdminCouponsApi.fetchKPIs()).data, staleTime: 1000 * 60 * 2 });

  const { status, error, data } = couponsQuery;
  const allCoupons = useMemo(() => data?.data ?? [], [data?.data]);
  const totalItems = data?.meta?.total ?? allCoupons.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / COUPONS_ITEMS_PER_PAGE));
  const actionInFlightRef = useRef(false);
  const runSingleFlight = useCallback(async (action: () => Promise<unknown>) => {
    if (actionInFlightRef.current) return;
    actionInFlightRef.current = true;
    try { await action(); } finally { actionInFlightRef.current = false; }
  }, []);
  useEffect(() => {
    if (status === 'success' && Number.isSafeInteger(totalPages) && currentPage > totalPages) setCurrentPage(totalPages);
  }, [status, totalPages, currentPage, setCurrentPage]);

  const { getIntentKey, clearIntentKey, createMutation, updateMutation, deleteMutation, toggleMutation } = useAdminCouponsMutations();
  const openAdd = useCallback(() => { setEditId(null); setForm(EMPTY_COUPON_FORM); setShowModal(true); }, [setEditId, setForm, setShowModal]);
  const openEdit = useCallback((coupon: Coupon) => {
    if (coupon.status === COUPON_STATUS.EXPIRED || coupon.validUntil < format(new Date(), 'yyyy-MM-dd')) return;
    setEditId(coupon.id);
    setForm(mapAdminCouponToFormValues(coupon));
    setShowModal(true);
  }, [setEditId, setForm, setShowModal]);

  const clearLastWriteIntent = useCallback(() => {
    if (lastWriteIntentIdRef.current) {
      clearIntentKey(lastWriteIntentIdRef.current);
      lastWriteIntentIdRef.current = null;
    }
  }, [clearIntentKey]);

  const saveCoupon = useCallback(async (formData: CouponFormValues, onValidationError?: (error: unknown) => void) => runSingleFlight(async () => {
    const payload = buildAdminCouponWritePayload(formData);
    try {
      if (editId) {
        const intentId = adminBillingCouponsManagementWriteIntent('update', payload, editId);
        lastWriteIntentIdRef.current = intentId;
        await updateMutation.mutateAsync({ id: editId, payload, idempotencyKey: getIntentKey(intentId), intentId });
        lastWriteIntentIdRef.current = null;
      } else {
        const intentId = adminBillingCouponsManagementWriteIntent('create', payload);
        lastWriteIntentIdRef.current = intentId;
        await createMutation.mutateAsync({ payload, idempotencyKey: getIntentKey(intentId), intentId });
        lastWriteIntentIdRef.current = null;
      }
    } catch (err) { onValidationError?.(err); }
  }), [editId, createMutation, getIntentKey, updateMutation, runSingleFlight]);

  const deleteCoupon = useCallback((id: string) => runSingleFlight(async () => {
    const intentId = `delete-coupon:${id}`;
    const ok = await confirm({ title: t('coupons.AdminCouponsConfirm.deleteTitle'), message: t('coupons.AdminCouponsConfirm.deleteMessage'), confirmText: t('coupons.AdminCouponsConfirm.deleteConfirm'), type: 'danger', requireTyping: true, confirmationPhrase: 'DELETE' });
    if (!ok) { clearIntentKey(intentId); return; }
    try { await deleteMutation.mutateAsync({ id, idempotencyKey: getIntentKey(intentId) }); } catch { /* mutation onError owns feedback */ }
  }), [confirm, clearIntentKey, deleteMutation, getIntentKey, t, runSingleFlight]);

  const toggleCoupon = useCallback((id: string) => runSingleFlight(async () => {
    const coupon = allCoupons.find((item) => item.id === id);
    if (!coupon || coupon.status === COUPON_STATUS.EXPIRED || coupon.validUntil < format(new Date(), 'yyyy-MM-dd')) return;
    const intentId = adminCouponToggleIntent(id, coupon.status === COUPON_STATUS.ACTIVE);
    try { await toggleMutation.mutateAsync({ id, idempotencyKey: getIntentKey(intentId), intentId }); } catch { /* mutation onError owns feedback */ }
  }), [allCoupons, getIntentKey, toggleMutation, runSingleFlight]);

  return {
    coupons: allCoupons, allCoupons, status, error, retry: couponsQuery.refetch, clearIntentKey, clearLastWriteIntent,
    kpis: kpisQuery.data ?? null, kpiStatus: kpisQuery.status, kpiError: kpisQuery.error, retryKpis: kpisQuery.refetch,
    branchOptions: branchReferencesQuery.data ?? [], branchOptionsStatus: branchReferencesQuery.status, retryBranchOptions: branchReferencesQuery.refetch,
    statusFilter, setStatusFilter: (value: string) => { useAdminCouponsStore.getState().setStatusFilter(value); setCurrentPage(1); },
    saving: createMutation.isPending || updateMutation.isPending,
    showModal, setShowModal, editId, form, setForm, dateRange, setDateRange,
    openAdd, openEdit, saveCoupon, deleteCoupon, toggleCoupon, currentPage, setCurrentPage, totalPages, totalItems,
  };
}

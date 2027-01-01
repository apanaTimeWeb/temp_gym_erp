"use client";
// RESPONSIBILITY: Owns all TanStack Query mutations and cache updates for Admin Coupons.
// DATA FLOW: Coupon form/action → mutation hook → AdminCouponsApi → TanStack Query invalidation → coupon UI and backend feedback.

import { useCallback, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_COUPONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_coupons_management/constants/AdminBillingCouponsManagementQueryKeys';
import { AdminCouponsApi } from '@/app/frontend_admin/admin_billing/billing_coupons_management/api/admin_billing_coupons_management_api';
import { useAdminCouponsStore } from '@/app/frontend_admin/admin_billing/billing_coupons_management/state/useAdminBillingCouponsManagementStore';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/feedback/AdminBillingCouponsManagementToastService';
import { clearAdminIdempotencyKey, getAdminIdempotencyKey } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementIdempotencyIntentStore';
import { extractSafeCouponErrorMessage } from '@/app/frontend_admin/admin_billing/billing_coupons_management/utils/AdminBillingCouponsManagementSafeError';
import type { AdminCouponsQueryTenantScope, Coupon, CouponWritePayload } from '@/app/frontend_admin/admin_billing/billing_coupons_management/types/AdminBillingCouponsManagementTypes';

/** @description useAdminCouponsMutations: Owns all TanStack Query mutations and cache updates for Admin Coupons. @dependencies Consumes AdminCouponsQueryKeys, AdminCouponsApi, useAdminCouponsStore, AdminNavigationLayoutToastService, AdminNavigationLayoutIdempotencyIntentStore. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminCouponsMutations() {
  const t = useTranslations();
  const { user } = usePermissions();
  const queryClient = useQueryClient();
  const store = useAdminCouponsStore();
  const tenantScope: AdminCouponsQueryTenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.id, user?.tenantId],
  );
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const getIntentKey = useCallback((intentId: string) => getAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const clearIntentKey = useCallback((intentId: string) => clearAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.lists(tenantScope) });
    void queryClient.invalidateQueries({ queryKey: ADMIN_COUPONS_QUERY_KEYS.kpis(tenantScope) });
  };

  const createMutation = useMutation({
    mutationFn: (variables: { payload: CouponWritePayload; idempotencyKey: string; intentId: string }) =>
      AdminCouponsApi.createCoupon(variables.payload, variables.idempotencyKey),
    onSuccess: (res, variables) => { clearIntentKey(variables.intentId); adminToast.success(res.message, 'admin-success-28c64429b0'); store.setShowModal(false); invalidate(); },
    onError: (err) => adminToast.error(extractSafeCouponErrorMessage(err, t('coupons.AdminRepair.requestFailed')), 'admin-error-000fe5d6ed'),
  });
  const updateMutation = useMutation({
    mutationFn: (variables: { id: string; payload: Partial<Coupon>; idempotencyKey: string; intentId: string }) =>
      AdminCouponsApi.updateCoupon(variables.id, variables.payload, variables.idempotencyKey),
    onSuccess: (res, variables) => { clearIntentKey(variables.intentId); adminToast.success(res.message, 'admin-success-268a88738b'); store.setShowModal(false); invalidate(); },
    onError: (err) => adminToast.error(extractSafeCouponErrorMessage(err, t('coupons.AdminRepair.requestFailed')), 'admin-error-1bf98dcfe1'),
  });
  const deleteMutation = useMutation({
    mutationFn: (variables: { id: string; idempotencyKey: string }) =>
      AdminCouponsApi.deleteCoupon(variables.id, variables.idempotencyKey),
    onSuccess: (res, variables) => { adminToast.success(res.message, 'admin-success-1eef48be92'); clearIntentKey(`delete-coupon:${variables.id}`); invalidate(); },
    onError: (err) => adminToast.error(extractSafeCouponErrorMessage(err, t('coupons.AdminRepair.requestFailed')), 'admin-error-aedbe2342a'),
  });
  const toggleMutation = useMutation({
    mutationFn: (variables: { id: string; idempotencyKey: string; intentId: string }) =>
      AdminCouponsApi.toggleCoupon(variables.id, variables.idempotencyKey),
    onSuccess: (res, variables) => { clearIntentKey(variables.intentId); adminToast.success(res.message, 'admin-success-c9f979e51f'); invalidate(); },
    onError: (err) => adminToast.error(extractSafeCouponErrorMessage(err, t('coupons.AdminRepair.requestFailed')), 'admin-error-4febc5f64f'),
  });

  return { getIntentKey, clearIntentKey, createMutation, updateMutation, deleteMutation, toggleMutation };
}

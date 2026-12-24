"use client";
// RESPONSIBILITY: Strict 1:1 mutations hook for billing_subscription_payment_methods (FCR-036 — setDefault & remove only).
// DATA FLOW: Payment method confirmation/action → mutation hook → AdminSubscriptionsApi → TanStack Query invalidation.

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS, type AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/constants/AdminBillingSubscriptionPaymentMethodsQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsToastService';
import { clearAdminIdempotencyKey, getAdminIdempotencyKey } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsIdempotencyIntentStore';
import { extractSafePaymentMethodErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/utils/AdminBillingSubscriptionPaymentMethodsSafeError';

export function useAdminSubscriptionsMutations() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const getIntentKey = useCallback((intentId: string) => getAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const clearIntentKey = useCallback((intentId: string) => clearAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const setDefaultPMMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => AdminSubscriptionsApi.setDefaultPaymentMethod(id, idempotencyKey),
    onSuccess: (response, variables) => {
      clearIntentKey(`set-default-payment-method:${variables.id}`);
      adminToast.success(response.message, 'admin-success-235b8623c8');
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'payment-methods') });
    },
    onError: (err) => adminToast.error(extractSafePaymentMethodErrorMessage(err, t('admin_billing_subscription_payment_methods.requestFailed')), 'admin-error-638550b7de'),
  });
  const removePMMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => AdminSubscriptionsApi.removePaymentMethod(id, idempotencyKey),
    onSuccess: (response, variables) => {
      clearIntentKey(`remove-payment-method:${variables.id}`);
      adminToast.success(response.message, 'admin-success-83e444b113');
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'payment-methods') });
    },
    onError: (err) => adminToast.error(extractSafePaymentMethodErrorMessage(err, t('admin_billing_subscription_payment_methods.requestFailed')), 'admin-error-3b8d91063d'),
  });
  return { setDefaultPMMutation, removePMMutation, getIntentKey, clearIntentKey };
}

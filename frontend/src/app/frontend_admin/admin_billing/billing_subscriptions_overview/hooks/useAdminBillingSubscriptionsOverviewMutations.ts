"use client";
// RESPONSIBILITY: Strict 1:1 mutations hook for billing_subscriptions_overview (FCR-108 — toggleAutoRenew only).
// DATA FLOW: Auto-renew confirmation → autoRenewMutation → AdminSubscriptionsApi.toggleAutoRenew → TanStack Query invalidation.

import { useCallback, useMemo, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/constants/AdminBillingSubscriptionsOverviewQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewToastService';
import { clearAdminIdempotencyKey, getAdminIdempotencyKey } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewIdempotencyIntentStore';
import { extractSafeOverviewErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewSafeError';
import type { AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/types/AdminBillingSubscriptionsOverviewTypes';

export function useAdminSubscriptionsMutations() {
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.id, user?.tenantId],
  );
  const queryClient = useQueryClient();
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const getIntentKey = useCallback((intentId: string) => getAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const clearIntentKey = useCallback((intentId: string) => clearAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const autoRenewMutation = useMutation({
    mutationFn: ({ idempotencyKey }: { intentId: string; idempotencyKey: string }) => AdminSubscriptionsApi.toggleAutoRenew(idempotencyKey),
    onSuccess: (response, variables) => {
      clearIntentKey(variables.intentId);
      adminToast.success(response.message, 'admin-success-8bbeec64');
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('subscription', tenantScope) });
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.key('kpis', tenantScope) });
    },
    onError: (err) => adminToast.error(extractSafeOverviewErrorMessage(err, t('subscriptions.AdminRepair.requestFailed')), 'admin-error-1067ba6b06'),
  });
  return { autoRenewMutation, getIntentKey, clearIntentKey };
}

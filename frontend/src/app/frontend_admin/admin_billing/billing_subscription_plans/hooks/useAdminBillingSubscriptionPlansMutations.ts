"use client";
// RESPONSIBILITY: Strict 1:1 mutations hook for billing_subscription_plans (FCR-104 — upgradePlan only).
// DATA FLOW: Plan upgrade confirmation → upgradeMutation → AdminSubscriptionsApi.upgradePlan → TanStack Query invalidation.

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SUBSCRIPTIONS_QUERY_KEYS, type AdminSubscriptionsQueryTenantScope } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/constants/AdminBillingSubscriptionPlansQueryKeys';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api';
import { useAdminSubscriptionsStore } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/state/useAdminBillingSubscriptionPlansStore';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/feedback/AdminBillingSubscriptionPlansToastService';
import { clearAdminIdempotencyKey, getAdminIdempotencyKey } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/utils/AdminBillingSubscriptionPlansIdempotencyIntentStore';
import { extractSafeSubscriptionPlanErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/utils/AdminBillingSubscriptionPlansSafeError';

export function useAdminSubscriptionsMutations() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantScope: AdminSubscriptionsQueryTenantScope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const store = useAdminSubscriptionsStore();
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const getIntentKey = useCallback((intentId: string) => getAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const clearIntentKey = useCallback((intentId: string) => clearAdminIdempotencyKey(idempotencyKeysRef.current, intentId), []);
  const upgradeMutation = useMutation({
    mutationFn: ({ planId, idempotencyKey }: { planId: string; idempotencyKey: string }) => AdminSubscriptionsApi.upgradePlan(planId, idempotencyKey),
    onSuccess: (response, variables) => {
      clearIntentKey(`upgrade-plan:${variables.planId}`);
      adminToast.success(response.message, 'admin-success-22dbbbf6');
      store.setShowUpgradeConfirm(null);
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'plans') });
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'subscription') });
      void queryClient.invalidateQueries({ queryKey: ADMIN_SUBSCRIPTIONS_QUERY_KEYS.scopedKey(tenantScope, 'kpis') });
    },
    onError: (err) => adminToast.error(extractSafeSubscriptionPlanErrorMessage(err, t('admin_billing_subscription_plans.requestFailed')), 'admin-error-adfbfcf78b'),
  });
  return { upgradeMutation, getIntentKey, clearIntentKey };
}

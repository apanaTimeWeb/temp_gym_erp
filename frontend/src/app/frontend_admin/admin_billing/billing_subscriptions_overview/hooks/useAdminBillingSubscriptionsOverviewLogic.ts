"use client";
// RESPONSIBILITY: Strict 1:1 business logic hook for billing_subscriptions_overview (FCR-108 — subscription, kpis, & toggleAutoRenew only).
// DATA FLOW: useAdminSubscriptionsQueries + useAdminSubscriptionsMutations -> Overview UI.

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { adminBillingSubscriptionsOverviewAutoRenewIntent } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/utils/AdminBillingSubscriptionsOverviewAutoRenewIntent';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewQueries';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewConfirm';
import { useAdminSubscriptionsMutations } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/hooks/useAdminBillingSubscriptionsOverviewMutations';

export function useAdminSubscriptionsLogic() {
  const t = useTranslations();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const {
    subscription, kpis, status, isPending,
    subscriptionStatus, subscriptionError, retrySubscription,
    kpisStatus, kpisError, retryKpis,
  } = useAdminSubscriptionsQueries();
  const { autoRenewMutation, getIntentKey, clearIntentKey } = useAdminSubscriptionsMutations();
  const pendingIntentRef = useRef<string | null>(null);

  const toggleAutoRenew = useCallback(async () => {
    if (!subscription || typeof subscription.autoRenew !== 'boolean') return;
    const intentId = adminBillingSubscriptionsOverviewAutoRenewIntent(subscription.autoRenew);
    if (pendingIntentRef.current !== null) return;
    pendingIntentRef.current = intentId;
    try {
      const nextState = subscription.autoRenew ? 'off' : 'on';
      const confirmed = await confirm({
        title: t('subscriptions.AdminSubscriptionsConfirm.autoRenewTitle'),
        message: t('subscriptions.AdminSubscriptionsConfirm.autoRenewMessage', { nextState }),
        confirmText: t('subscriptions.AdminSubscriptionsConfirm.autoRenewConfirm'),
        type: 'warning',
      });
      if (!confirmed) { clearIntentKey(intentId); return; }
      const idempotencyKey = getIntentKey(intentId);
      await autoRenewMutation.mutateAsync({ intentId, idempotencyKey });
    } catch {
      // Mutation onError owns user feedback; preserve intent key for safe idempotent retry.
    } finally {
      pendingIntentRef.current = null;
    }
  }, [autoRenewMutation, clearIntentKey, confirm, getIntentKey, subscription, t]);

  return {
    subscription,
    kpis,
    status,
    isPending,
    subscriptionStatus,
    subscriptionError,
    retrySubscription,
    kpisStatus,
    kpisError,
    retryKpis,
    toggleAutoRenew,
    togglingAutoRenew: autoRenewMutation.isPending,
  };
}

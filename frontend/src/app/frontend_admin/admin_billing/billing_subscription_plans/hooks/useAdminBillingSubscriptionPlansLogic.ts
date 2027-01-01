"use client";
// RESPONSIBILITY: Strict 1:1 business logic hook for billing_subscription_plans (FCR-104 — plans & upgradePlan only).
// DATA FLOW: useAdminSubscriptionsQueries + useAdminSubscriptionsMutations -> PlanCards UI.

import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { useAdminSubscriptionsStore } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/state/useAdminBillingSubscriptionPlansStore';
import { useAdminSubscriptionsQueries } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansQueries';
import { useAdminNavigationLayoutConfirm } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansConfirm';
import { useAdminSubscriptionsMutations } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansMutations';

export function useAdminSubscriptionsLogic() {
  const t = useTranslations();
  const { confirm } = useAdminNavigationLayoutConfirm();
  const { showUpgradeConfirm, setShowUpgradeConfirm } = useAdminSubscriptionsStore();
  const { plans, plansStatus, plansError, retryPlans, status, isPending } = useAdminSubscriptionsQueries();
  const { upgradeMutation, getIntentKey, clearIntentKey } = useAdminSubscriptionsMutations();
  const pendingIntentRef = useRef<string | null>(null);

  const handleUpgrade = useCallback(async (planId: string, planName: string) => {
    if (!plans.some((plan) => plan.id === planId && !plan.isCurrent)) return;
    const intentId = `upgrade-plan:${planId}`;
    if (pendingIntentRef.current !== null) return;
    pendingIntentRef.current = intentId;
    try {
      const confirmed = await confirm({
        title: t('subscriptions.AdminSubscriptionsConfirm.upgradeTitle', { planName }),
        message: t('subscriptions.AdminSubscriptionsConfirm.upgradeMessage', { planName }),
        confirmText: t('subscriptions.AdminSubscriptionsConfirm.upgradeConfirm'),
        type: 'info',
      });
      if (!confirmed) { clearIntentKey(intentId); return; }
      const idempotencyKey = getIntentKey(intentId);
      await upgradeMutation.mutateAsync({ planId, idempotencyKey });
    } catch {
      // Mutation onError owns user feedback; preserve intent key for safe idempotent retry.
    } finally {
      pendingIntentRef.current = null;
    }
  }, [clearIntentKey, confirm, getIntentKey, plans, t, upgradeMutation]);

  return {
    plans,
    plansStatus,
    plansError,
    retryPlans,
    status,
    isPending,
    handleUpgrade,
    upgrading: upgradeMutation.isPending,
    showUpgradeConfirm,
    setShowUpgradeConfirm,
  };
}

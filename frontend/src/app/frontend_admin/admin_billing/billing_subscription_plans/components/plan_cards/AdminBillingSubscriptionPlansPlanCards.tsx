"use client";
// RESPONSIBILITY: SaaS plan comparison cards with upgrade CTA and safe error handling.
// DATA FLOW: Main logic prop (or standalone hook) -> AdminSubscriptionsManagementPlanCards -> AdminSubscriptionsPlanCard grid.

import { useTranslations } from 'next-intl';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansLogic';
import AdminSubscriptionsPlanCard from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/plan_cards/AdminBillingSubscriptionPlansPlanCard';
import { extractSafeSubscriptionPlanErrorMessage } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/utils/AdminBillingSubscriptionPlansSafeError';

type PlansLogicSnapshot = Pick<
  ReturnType<typeof useAdminSubscriptionsLogic>,
  'plans' | 'handleUpgrade' | 'upgrading' | 'plansStatus' | 'plansError' | 'retryPlans'
>;

function PlanCardsView({ logic }: { logic: PlansLogicSnapshot }) {
  const t = useTranslations();
  const { plans, handleUpgrade, upgrading, plansStatus, plansError, retryPlans } = logic;

  if (plansStatus === 'pending') {
    return (
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pt-2"
        role="status"
        aria-live="polite"
        aria-busy="true"
        data-testid="subscriptions-management-subscriptions-management-plan-cards-status-region"
      >
        <span className="sr-only">{t('subscriptions.AdminSubscriptionsError.loadingPlans')}</span>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="bg-card border border-border rounded-xl p-5 space-y-4 motion-safe:animate-pulse" aria-hidden="true">
            <div className="h-5 w-20 rounded-full bg-skeleton-base" />
            <div className="h-8 w-32 rounded bg-skeleton-base" />
            <div className="space-y-2 pt-2">
              <div className="h-4 rounded bg-skeleton-base" />
              <div className="h-4 w-5/6 rounded bg-skeleton-base" />
              <div className="h-4 w-4/6 rounded bg-skeleton-base" />
            </div>
            <div className="h-11 rounded-xl bg-skeleton-base" />
          </div>
        ))}
      </div>
    );
  }
  if (plansStatus === 'error') {
    const safeDetail = extractSafeSubscriptionPlanErrorMessage(plansError, '');
    return (
      <div className="p-8 text-center rounded-xl border border-border bg-danger-bg" role="alert">
        <p className="text-danger-text text-sm font-medium">{t('subscriptions.AdminSubscriptionsError.plansLoadFailed')}</p>
        {safeDetail ? <p className="mt-1 text-xs text-secondary">{safeDetail}</p> : null}
        <button
          type="button"
          onClick={() => void retryPlans()}
          className="mt-3 min-h-11 min-w-11 rounded-lg border border-border bg-card px-4 text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="subscriptions-management-subscriptions-management-plan-cards-retry-plans"
        >
          {t('subscriptions.AdminSubscriptionsError.retry')}
        </button>
      </div>
    );
  }
  if (plans.length === 0) {
    return <div className="p-8 text-center text-secondary">{t('subscriptions.AdminSubscriptionsError.noPlans')}</div>;
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pt-2">
      {plans.map((plan) => (
        <AdminSubscriptionsPlanCard key={plan.id} plan={plan} onUpgrade={handleUpgrade} upgrading={upgrading} />
      ))}
    </div>
  );
}

function StandalonePlanCards() {
  const logic = useAdminSubscriptionsLogic();
  return <PlanCardsView logic={logic} />;
}

export default function AdminSubscriptionsManagementPlanCards({ logic }: { logic?: PlansLogicSnapshot }) {
  if (logic) return <PlanCardsView logic={logic} />;
  return <StandalonePlanCards />;
}

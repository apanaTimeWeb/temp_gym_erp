"use client";
// RESPONSIBILITY: Main client shell for Subscription Plans; owns the single useAdminSubscriptionsLogic instance, mounts ConfirmProvider, SectionErrorBoundary, and ToastViewport.
// DATA FLOW: Route Server Component page.tsx -> Main -> ConfirmProvider -> SectionErrorBoundary -> PlanCards + ToastViewport.

import { useTranslations } from 'next-intl';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/hooks/useAdminBillingSubscriptionPlansLogic';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/feedback/AdminBillingSubscriptionPlansConfirmProvider';
import AdminSubscriptionsManagementPlanCards from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/plan_cards/AdminBillingSubscriptionPlansPlanCards';
import { AdminBillingSubscriptionPlansSectionErrorBoundary } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/shell/AdminBillingSubscriptionPlansSectionErrorBoundary';
import AdminBillingSubscriptionPlansToastViewport from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/feedback/AdminBillingSubscriptionPlansToastViewport';

function AdminBillingSubscriptionPlansContent() {
  const t = useTranslations();
  const logic = useAdminSubscriptionsLogic();

  return (
    <main className="min-h-full bg-page p-4 sm:p-6 text-text-primary space-y-5">
      <h1 className="text-2xl font-bold">{t('subscriptions.admin_subscriptions_main.auto_tabPlans')}</h1>
      <section className="space-y-5" aria-label={t('subscriptions.admin_subscriptions_main.ariaPlansWorkflow')}>
        <AdminBillingSubscriptionPlansSectionErrorBoundary sectionName="plan-cards">
          <AdminSubscriptionsManagementPlanCards logic={logic} />
        </AdminBillingSubscriptionPlansSectionErrorBoundary>
      </section>
      <AdminBillingSubscriptionPlansToastViewport />
    </main>
  );
}

export default function AdminBillingSubscriptionPlansMain() {
  return (
    <AdminNavigationLayoutConfirmProvider>
      <AdminBillingSubscriptionPlansContent />
    </AdminNavigationLayoutConfirmProvider>
  );
}

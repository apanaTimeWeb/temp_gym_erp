// RESPONSIBILITY: Renders/orchestrates SuperadminBillingPlansMain within its owning Superadmin feature module; no direct backend implementation.
'use client';
import { useTranslations } from 'next-intl';

import SuperadminBillingPlansPlanCreateModal from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_modals/SuperadminBillingPlansManagementPlanCreateModal';
import SuperadminBillingPlansPlanEditModal from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_modals/SuperadminBillingPlansManagementPlanEditModal';
import SuperadminBillingPlansList from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_tables_and_lists/SuperadminBillingPlansManagementList';
import SuperadminBillingPlansManagementUpgradeRequestsPanel from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/plans_management_tables_and_lists/SuperadminBillingPlansManagementUpgradeRequestsPanel';
import SuperadminBillingPlansManagementSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/components/SuperadminBillingPlansManagementSectionErrorBoundary';
import { useSuperadminBillingPlansManagementStore } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/state/useSuperadminBillingPlansManagementStore';

export default function SuperadminBillingPlansManagementMain() {
  const t = useTranslations('superadmin_billing_plans');
  const openCreateModal = useSuperadminBillingPlansManagementStore((state) => state.openCreateModal);

  return (
    <div className="space-y-6" data-testid="superadmin_billing_plans-superadmin-plans-main-page">
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary">{t('ui.subscription_plans_220d816e')}</h1>
          <p className="text-text-secondary text-sm mt-1">{t('ui.manage_pricing_tiers_and_limits_for_gyms_b565ab9a')}</p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 rounded-xl text-sm font-semibold shadow-card motion-safe:transition-all motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 w-full sm:w-auto shrink-0 cursor-pointer"
          data-testid="superadmin_billing_plans-superadmin-plans-main-main-create-new-plan"
        >
          {t('ui.create_new_plan_ec496c23')}
        </button>
      </section>

      <SuperadminBillingPlansManagementSectionErrorBoundary>
        <SuperadminBillingPlansList />
      </SuperadminBillingPlansManagementSectionErrorBoundary>
      <SuperadminBillingPlansManagementSectionErrorBoundary>
        <SuperadminBillingPlansManagementUpgradeRequestsPanel />
      </SuperadminBillingPlansManagementSectionErrorBoundary>
      <SuperadminBillingPlansPlanCreateModal />
      <SuperadminBillingPlansPlanEditModal />
    </div>
  );
}

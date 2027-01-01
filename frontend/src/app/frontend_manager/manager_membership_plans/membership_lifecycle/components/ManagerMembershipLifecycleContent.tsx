// RESPONSIBILITY: Orchestrates the membership_lifecycle workspace, section error boundary, tabs, and modals.
'use client';
import { useTranslations } from 'next-intl';

import ManagerMembershipLifecycleCrudModal from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleCrudModal';
import ManagerMembershipLifecycleRequestChangeModal from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleRequestChangeModal';
import { ManagerMembershipLifecycleSectionBoundary } from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleSectionBoundary';
import ManagerMembershipLifecycleTabs from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleTabs';

/** Renders the membership_lifecycle workspace wrapped in a module-local ErrorBoundary. */
export function ManagerMembershipLifecycleContent() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');

  return (
    <div className="min-h-full pb-10">
      <div className="p-4 sm:p-6 space-y-5">
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
          <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_MEMBERSHIP_PLANS')}</h1>
        </div>
        <ManagerMembershipLifecycleSectionBoundary
          title={t('BOUNDARY_TITLE')}
          message={t('BOUNDARY_MESSAGE')}
          retryLabel={t('BOUNDARY_RETRY')}
        >
          <ManagerMembershipLifecycleTabs data-testid="manager_plans-managerplanscontent-plans-tabs-1" />
        </ManagerMembershipLifecycleSectionBoundary>
      </div>

      <ManagerMembershipLifecycleRequestChangeModal />
      <ManagerMembershipLifecycleCrudModal />
    </div>
  );
}

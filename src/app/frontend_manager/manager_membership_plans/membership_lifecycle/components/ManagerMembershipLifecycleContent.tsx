// RESPONSIBILITY: Renders ManagerMembershipLifecycleContent's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useTranslations } from 'next-intl';

import ManagerMembershipLifecycleCrudModal from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleCrudModal';
import ManagerMembershipLifecycleRequestChangeModal from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleRequestChangeModal';
import ManagerMembershipLifecycleTabs from '@/app/frontend_manager/manager_membership_plans/membership_lifecycle/components/ManagerMembershipLifecycleTabs';


/** @description Renders the ManagerMembershipLifecycleContent component for its owning Manager frontend boundary. @dependencies Data flow: useManagerMembershipLifecycleLogic → Tabs, Toolbar, Grid, request-change modal, and create/edit modal. @edge-case Preserves modal lifecycle. */
export function ManagerMembershipLifecycleContent() {
  const t = useTranslations('MANAGER_MEMBERSHIP_LIFECYCLE');

  return (
    <div className="min-h-full pb-10">
      

      <div className="p-4 sm:p-6 space-y-5">
        <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-card dark:bg-gradient-to-br dark:from-[#211334] dark:via-[#141B2D] dark:to-[#0C1220] p-5 sm:p-6 shadow-card">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#A855F7] via-[#38BDF8] to-transparent" />
          <h1 className="relative text-page-title font-extrabold text-text-primary">{t('COPY_MEMBERSHIP_PLANS')}</h1>
        </div>
        <ManagerMembershipLifecycleTabs  data-testid="manager_plans-managerplanscontent-plans-tabs-1"/>
      </div>

      <ManagerMembershipLifecycleRequestChangeModal />
      <ManagerMembershipLifecycleCrudModal />
    </div>
  );
}

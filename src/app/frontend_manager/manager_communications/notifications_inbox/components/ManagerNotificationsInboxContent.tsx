// RESPONSIBILITY: Renders ManagerNotificationsInboxContent's feature UI and composes KPI summary and inbox table.
'use client';

import ManagerNotificationsInboxKPIs from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxKPIs';
import ManagerNotificationsInboxTable from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxTable';

/** @description Renders the ManagerNotificationsInboxContent layout shell for KPI cards and notifications list. @dependencies Module-owned KPI and Table components. @edge-case Keeps vertical rhythm consistent across mobile and desktop viewports. */
export function ManagerNotificationsInboxContent() {
  return (
    <div className="min-h-full pb-10">
      <div className="space-y-6">
        <ManagerNotificationsInboxKPIs />
        <ManagerNotificationsInboxTable />
      </div>
    </div>
  );
}

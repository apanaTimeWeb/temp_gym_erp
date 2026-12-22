// RESPONSIBILITY: Composes KPI summary and inbox table under independent section ErrorBoundaries.
'use client';
import { useTranslations } from 'next-intl';

import ManagerNotificationsInboxKPIs from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxKPIs';
import ManagerNotificationsInboxSectionBoundary from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxSectionBoundary';
import ManagerNotificationsInboxTable from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxTable';

/** @description Renders the layout shell for KPI cards and notifications list with isolated failure recovery. */
export function ManagerNotificationsInboxContent() {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  return (
    <div className="min-h-full pb-10">
      <div className="space-y-6">
        <ManagerNotificationsInboxSectionBoundary
          sectionName="kpis"
          fallbackMessage={t('COPY_KPI_ERROR')}
          retryLabel={t('COPY_TRY_AGAIN_1')}
        >
          <ManagerNotificationsInboxKPIs />
        </ManagerNotificationsInboxSectionBoundary>
        <ManagerNotificationsInboxSectionBoundary
          sectionName="inbox-list"
          fallbackMessage={t('TEXT_GENERIC_ERROR')}
          retryLabel={t('COPY_TRY_AGAIN_1')}
        >
          <ManagerNotificationsInboxTable />
        </ManagerNotificationsInboxSectionBoundary>
      </div>
    </div>
  );
}

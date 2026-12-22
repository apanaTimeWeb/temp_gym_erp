"use client";
// RESPONSIBILITY: Route-level orchestrator for the Admin Notifications feature.
// DATA FLOW: feature data/state and user input → AdminCommunicationNotificationsCenterMain → accessible UI/events routed to owning hooks (admin_communication/communication_notifications_center/components/main_view/AdminCommunicationNotificationsCenterMain.tsx)

import { useTranslations } from 'next-intl';
import AdminNotificationsClient from '@/app/frontend_admin/admin_communication/communication_notifications_center/components/client/AdminCommunicationNotificationsCenterClient';
import { AdminCommunicationNotificationsCenterSectionErrorBoundary } from '@/app/frontend_admin/admin_communication/communication_notifications_center/components/shell/AdminCommunicationNotificationsCenterSectionErrorBoundary';
import AdminCommunicationNotificationsCenterToastViewport from '@/app/frontend_admin/admin_communication/communication_notifications_center/components/feedback/AdminCommunicationNotificationsCenterToastViewport';

/**
 * @description Composes the Notifications page surface without owning feature business state or API behavior.
 * @dependencies Depends only on the module-owned Notifications client view, ErrorBoundary, and ToastViewport.
 * @edge-case Keeps route entry rendering stable while all interactive behavior stays in module hooks/components.
 */
export default function AdminCommunicationNotificationsCenterMain() {
  const t = useTranslations('admin_communication_notifications_center');
  return (
    <main className="min-h-full pb-10">
      <div className="w-full p-4 sm:p-6 space-y-6">
        <h1 className="text-2xl font-bold text-text-primary">{t('pageTitle')}</h1>
        <AdminCommunicationNotificationsCenterSectionErrorBoundary sectionName="client">
          <AdminNotificationsClient />
        </AdminCommunicationNotificationsCenterSectionErrorBoundary>
      </div>
      <AdminCommunicationNotificationsCenterToastViewport />
    </main>
  );
}

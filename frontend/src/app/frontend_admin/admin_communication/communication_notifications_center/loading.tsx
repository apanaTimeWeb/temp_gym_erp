// RESPONSIBILITY: Renders the loading fallback for the notifications module.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_communication/communication_notifications_center/loading.tsx)

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_communication/communication_notifications_center/components/AdminCommunicationNotificationsCenterTableSkeleton';

/**
 * AdminNotificationsLoading renders the admin notifications loading UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminNotificationsLoading() {
  const t = await getTranslations('notifications.admin_notifications_list_skeleton');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="p-4 sm:p-6 space-y-6" data-testid="admin_notifications-loading-state">
      <span className="sr-only">{t('text_dc258532ad')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-10 w-48 bg-skeleton-base rounded-lg border border-border motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="h-10 w-1/3 bg-skeleton-base rounded-lg border border-border motion-safe:animate-pulse motion-safe:duration-base" />
        <AdminNavigationLayoutTableSkeleton rows={8} />
      </div>
    </div>
  );
}

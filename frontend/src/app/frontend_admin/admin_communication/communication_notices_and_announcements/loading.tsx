// RESPONSIBILITY: Renders/orchestrates loading for the admin module; UI composition stays here and business/API logic remains in dedicated hooks and APIs.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_communication/communication_notices_and_announcements/loading.tsx)

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/AdminCommunicationNoticesAndAnnouncementsTableSkeleton';

/**
 * AdminAnnouncementsLoading renders the admin announcements loading UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminAnnouncementsLoading() {
  const t = await getTranslations('announcements.admin_announcements_kpis');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="p-4 sm:p-6 space-y-5" data-testid="admin_announcements-loading-state">
      <span className="sr-only">{t('loadingLabel')}</span>
      <div aria-hidden="true" className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={`announcements-skeleton-${i}`} className="h-24 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
          ))}
        </div>
        <div className="h-20 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <AdminNavigationLayoutTableSkeleton rows={7} cols={7} />
      </div>
    </div>
  );
}

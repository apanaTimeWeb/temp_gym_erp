// RESPONSIBILITY: Renders AdminCampaignsLoading for the admin frontend module; feature logic stays in dedicated hooks, stores, APIs, and schemas.
// DATA FLOW: Next.js route/lifecycle or owning module entry → feature-local components/hooks/contracts → host integration boundary (admin_communication/communication_whatsapp_campaigns/loading.tsx)

import { getTranslations } from 'next-intl/server';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_communication/communication_whatsapp_campaigns/components/AdminCommunicationWhatsappCampaignsTableSkeleton';

/**
 * AdminCampaignsLoading renders the admin campaigns loading UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 */
export default async function AdminCampaignsLoading() {
  const t = await getTranslations('campaigns.admin_campaigns_main');
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="w-full space-y-6 p-4 sm:p-6" data-testid="admin_campaigns-loading-state">
      <span className="sr-only">{t('auto_1591648946')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-7 w-full max-w-56 rounded bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="h-4 w-full max-w-xs rounded bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          <div className="h-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
          <div className="h-36 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        </div>
        <AdminNavigationLayoutTableSkeleton />
      </div>
    </div>
  );
}

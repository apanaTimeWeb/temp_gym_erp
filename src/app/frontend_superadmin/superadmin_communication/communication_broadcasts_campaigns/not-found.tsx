// RESPONSIBILITY: Renders/orchestrates not-found within its owning Superadmin feature module; no direct backend implementation.
'use client';
// RESPONSIBILITY: Renders the branded superadmin_communication_broadcasts not-found state and provides recovery navigation to the owning feature.
import { useTranslations } from 'next-intl';

import Link from 'next/link';

import { SUPERADMIN_COMMUNICATION_BROADCASTS_CAMPAIGNS_ROUTES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/config/superadmin_communication_broadcasts_campaigns.url_config';



/**
 * @description Renders the module-local 404 state using semantic design tokens and the owning URL config.
 * @dependencies Uses module-local translations and URL configuration only.
 * @edge-case Keeps recovery navigation within the owning module so not-found flows do not leak into sibling business features.
 */
export default function SuperadminCommunicationBroadcastsNotFound() {
  const t = useTranslations('superadmin_communication_broadcasts');
  return (
    <div className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center" data-testid="superadmin_communication_broadcasts-not-found-state">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating text-text-secondary" aria-hidden="true">
        <span className="text-lg font-bold text-text-secondary">404</span>
      </div>
      <div>
        <h1 className="text-lg font-semibold text-text-primary">{t('ui.page_not_found_title')}</h1>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link href={SUPERADMIN_COMMUNICATION_BROADCASTS_CAMPAIGNS_ROUTES.MAIN} data-testid="superadmin_communication_broadcasts-not-found-back" className="min-h-11 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary motion-safe:transition-all motion-safe:duration-base hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t('ui.back_to_module')}</Link>
    </div>
  );
}

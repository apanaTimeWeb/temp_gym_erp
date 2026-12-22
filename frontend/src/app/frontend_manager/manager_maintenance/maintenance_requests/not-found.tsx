// RESPONSIBILITY: Renders the manager maintenance route-segment not-found fallback and provides safe recovery navigation.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { MANAGER_MAINTENANCE_REQUESTS_ROUTES } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/config/manager_maintenance_requests.url_config';

/** @description Renders the manager_maintenance route boundary. */
export default async function NotFound() {
  const t = await getTranslations('MANAGER_MAINTENANCE_REQUESTS');
  return (
    <div className="m-4 sm:m-6 rounded-xl border border-border bg-card p-8 text-center shadow-card">
      <h2 className="text-lg font-bold text-text-primary">{t("TEXT_404_TITLE")}</h2>
      <p className="mt-2 text-sm text-text-secondary">{t("TEXT_404_DESCRIPTION")}</p>
      <Link data-testid="manager_maintenance-not-found-home" href={MANAGER_MAINTENANCE_REQUESTS_ROUTES.PAGES.HOME} className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page">{t("TEXT_404_RETURN")}</Link>
    </div>
  );
}

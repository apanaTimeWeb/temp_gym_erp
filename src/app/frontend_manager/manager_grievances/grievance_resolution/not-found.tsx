// RESPONSIBILITY: Renders the manager grievance route-segment not-found fallback and provides safe recovery navigation.
import Link from 'next/link';
import { MANAGER_GRIEVANCE_RESOLUTION_ROUTES } from '@/app/frontend_manager/manager_grievances/grievance_resolution/config/manager_grievance_resolution.url_config';
import { getTranslations } from 'next-intl/server';

/** @description Renders the manager_grievance route boundary. @dependencies Uses only the route's owning module and approved application infrastructure. @edge-case Provides documented loading, error, not-found, or route-entry behavior without introducing business logic outside the feature boundary. */
export default async function NotFound() {
  const t = await getTranslations('MANAGER_GRIEVANCE_RESOLUTION');
  return (
    <div className="min-h-dvh flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-8 text-center shadow-card motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:hover:-translate-y-1">
        <h2 className="text-lg font-bold text-text-primary">{t("TEXT_404_TITLE")}</h2>
        <p className="mt-2 text-sm text-text-secondary">{t("TEXT_404_DESCRIPTION")}</p>
        <Link
          data-testid="manager_grievance-not-found-home"
          href={MANAGER_GRIEVANCE_RESOLUTION_ROUTES.PAGES.HOME}
          className="mt-5 inline-flex min-h-11 min-w-11 items-center rounded-lg bg-primary hover:bg-primary-hover px-4 font-semibold text-on-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t("TEXT_404_RETURN")}
        </Link>
      </div>
    </div>
  );
}

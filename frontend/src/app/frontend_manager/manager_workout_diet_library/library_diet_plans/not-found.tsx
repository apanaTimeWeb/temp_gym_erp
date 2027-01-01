// RESPONSIBILITY: Renders the manager_library route boundary (async) and delegates feature behavior to module-owned components/hooks; it does not own transport logic.
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { MANAGER_LIBRARY_DIET_PLANS_ROUTES } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/config/manager_library_diet_plans.url_config';

/** @description Renders the manager_library route boundary. @dependencies Uses only the route's owning module and approved application infrastructure. @edge-case Provides documented loading, error, not-found, or route-entry behavior without introducing business logic outside the feature boundary. */
export default async function NotFound() {
  const t = await getTranslations('MANAGER_LIBRARY_DIET_PLANS');
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center p-8 text-center">
      <h2 className="text-4xl font-bold text-text-primary mb-4">404</h2>
      <h3 className="text-2xl font-semibold mb-2">{t('TEXT_404_TITLE')}</h3>
      <p className="text-text-secondary mb-8 max-w-md">{t('TEXT_404_DESCRIPTION')}</p>
      <Link data-testid="manager_library-not-found-home" href={MANAGER_LIBRARY_DIET_PLANS_ROUTES.PAGES.LIBRARY} className="min-h-11 inline-flex items-center justify-center px-6 py-2 bg-primary text-on-primary rounded-lg hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer">
        {t('TEXT_404_RETURN')}
      </Link>
    </div>
  );
}

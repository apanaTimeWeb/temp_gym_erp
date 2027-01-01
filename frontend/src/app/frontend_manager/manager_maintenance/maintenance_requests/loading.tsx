// RESPONSIBILITY: Renders the Manager maintenance route loading skeleton matching the page layout.
import { getTranslations } from 'next-intl/server';

const LOADING_SKELETON_KEYS = [
  'maintenance-skeleton-1',
  'maintenance-skeleton-2',
  'maintenance-skeleton-3',
] as const;

/** @description Renders the manager_maintenance route loading skeleton boundary. */
export default async function Loading() {
  const t = await getTranslations('MANAGER_MAINTENANCE_REQUESTS');
  return (
    <div
      className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      role="status"
      aria-busy="true"
      aria-label={t('TEXT_LOADING')}
    >
      {LOADING_SKELETON_KEYS.map((key) => (
        <div
          key={key}
          className="h-44 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse"
        >
          <div className="h-5 w-1/3 m-5 rounded bg-skeleton-highlight" />
          <div className="h-4 w-2/3 mx-5 rounded bg-skeleton-highlight" />
        </div>
      ))}
    </div>
  );
}

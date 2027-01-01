// RESPONSIBILITY: Renders the accessible skeleton loading fallback for the dashboard layout.
import { getTranslations } from 'next-intl/server';

const KPI_ROW_ONE_KEYS = ['loading-kpi-1-1', 'loading-kpi-1-2', 'loading-kpi-1-3', 'loading-kpi-1-4'] as const;
const KPI_ROW_TWO_KEYS = ['loading-kpi-2-1', 'loading-kpi-2-2', 'loading-kpi-2-3', 'loading-kpi-2-4'] as const;

/** @description Route-level DashboardLoading for the Manager frontend module. */
export default async function DashboardLoading() {
  const t = await getTranslations('MANAGER_DASHBOARD');
  return (
    <div role="status" aria-live="polite" aria-busy="true" aria-label={t('COPY_LOADING_DASHBOARD')} className="min-h-full p-6 space-y-6 bg-page">
      <span className="sr-only">{t('COPY_LOADING_DASHBOARD')}</span>
      <div className="h-16 bg-skeleton-base rounded-xl motion-safe:animate-pulse" aria-hidden="true" />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {KPI_ROW_ONE_KEYS.map((cardId) => (
          <div key={cardId} className="h-28 bg-card rounded-xl motion-safe:animate-pulse border border-border" aria-hidden="true" />
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {KPI_ROW_TWO_KEYS.map((cardId) => (
          <div key={cardId} className="h-28 bg-card rounded-xl motion-safe:animate-pulse border border-border" aria-hidden="true" />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 h-80 bg-card rounded-xl motion-safe:animate-pulse border border-border" aria-hidden="true" />
        <div className="space-y-4">
          <div className="h-48 bg-card rounded-xl motion-safe:animate-pulse border border-border" aria-hidden="true" />
          <div className="h-28 bg-card rounded-xl motion-safe:animate-pulse border border-border" aria-hidden="true" />
        </div>
      </div>

      <div className="h-40 bg-card rounded-xl motion-safe:animate-pulse border border-border" aria-hidden="true" />
    </div>
  );
}

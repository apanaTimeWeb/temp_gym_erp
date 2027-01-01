// RESPONSIBILITY: Renders Superadmin System Ops Cache Management Redis Telemetry Section using its declared props and feature-local hooks.
'use client';

import { useTranslations } from 'next-intl';

import SuperadminSystemOpsCacheManagementRedisTelemetry from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/components/SuperadminSystemOpsCacheManagementRedisTelemetry';

import type { SuperadminSystemOpsCacheManagementRedisTelemetrySectionProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_cache_management/types/superadmin_system_ops_cache_management_redis_telemetry_section.types';

/** @description Renders loading, error, unavailable, or live Redis telemetry states safely. */
export default function SuperadminSystemOpsCacheManagementRedisTelemetrySection({
  isPending,
  isError,
  telemetry,
  onRetry,
}: SuperadminSystemOpsCacheManagementRedisTelemetrySectionProps) {
  const t = useTranslations('superadmin_system_ops_cache_management');
  if (isPending) {
    return (
      <section className="rounded-xl border border-border bg-card p-6 shadow-card" aria-busy="true" role="status">
        <h2 className="font-semibold text-text-primary">{t('ui.redis_telemetry_loading')}</h2>
        <div className="mt-4 h-28 rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
      </section>
    );
  }
  if (isError) {
    return (
      <section className="flex flex-col items-start gap-3 rounded-xl border border-border bg-danger-bg p-6 shadow-card" role="alert">
        <h2 className="font-semibold text-danger-text">{t('ui.redis_telemetry_error')}</h2>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-11 min-w-11 rounded-md border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
        >
          {t('ui.retry')}
        </button>
      </section>
    );
  }
  if (!telemetry) {
    return (
      <section className="rounded-xl border border-border bg-card p-6 shadow-card" role="status">
        <h2 className="font-semibold text-text-primary">{t('ui.redis_telemetry_unavailable')}</h2>
      </section>
    );
  }
  return (
    <div className="space-y-4">
      {telemetry.status === 'DISCONNECTED' ? (
        <section
          className="rounded-xl border border-warning bg-warning-bg p-4 text-sm font-medium text-warning-text"
          role="status"
          data-testid="superadmin_system_ops_cache_management-redis-disconnected-banner"
        >
          {t('ui.redis_telemetry_unavailable')}
        </section>
      ) : null}
      <SuperadminSystemOpsCacheManagementRedisTelemetry telemetry={telemetry} />
    </div>
  );
}

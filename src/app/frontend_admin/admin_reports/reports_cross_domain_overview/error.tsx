"use client";
import { useEffect } from 'react';
import { useTranslations } from 'next-intl';

export default function AdminReportsCrossDomainOverviewError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations('reports_cross_domain_overview.error');
  useEffect(() => {
    /* Framework boundary receives a sanitized route error; host monitoring remains authoritative. */
  }, [error]);

  return (
    <div className="space-y-3 p-6" role="alert">
      <h1 className="text-xl font-semibold text-text-primary">{t('title')}</h1>
      <p className="text-sm text-secondary">{t('description')}</p>
      <button
        type="button"
        onClick={reset}
        data-testid="admin_reports_cross_domain_overview-route-retry"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg bg-primary px-4 font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
      >
        {t('retry')}
      </button>
    </div>
  );
}

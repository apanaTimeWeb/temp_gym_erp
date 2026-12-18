"use client";
// RESPONSIBILITY: Localized accessible loading skeleton matching Reports layout.
// DATA FLOW: Next.js route suspense boundary → ReportsLoading → reduced-motion skeleton.

import { useTranslations } from 'next-intl';

/** @description Reserves layout geometry to prevent CLS while attendance reports load. */
export default function ReportsLoading() {
  const t = useTranslations();
  return (
    <div className="p-4 sm:p-6 space-y-6" data-testid="admin_attendance-loading-state" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t('reports.admin_reports_main.loadingSection')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="min-h-12 w-48 bg-skeleton-base rounded-lg motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {['row-1', 'row-2', 'row-3', 'row-4'].map((id) => (
            <div key={`reports-skeleton-${id}`} className="min-h-28 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
          ))}
        </div>
        <div className="min-h-12 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
        <div className="min-h-80 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border motion-safe:duration-base" />
      </div>
    </div>
  );
}

"use client";
// RESPONSIBILITY: Accessible skeleton loading fallback shared safely by loading.tsx and AdminGymsComparisonMain.
// DATA FLOW: Loading route or pending query -> accessible status region skeleton.

import { useTranslations } from 'next-intl';

export default function AdminGymsComparisonSkeleton() {
  const t = useTranslations('admin_gyms_comparison');
  return (
    <div
      className="min-h-full p-4 sm:p-6 space-y-6 bg-page"
      role="status"
      aria-busy="true"
      aria-live="polite"
      data-testid="admin_gyms_comparison-loading-state"
    >
      <span className="sr-only">{t('loading_page')}</span>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-16 bg-skeleton-base rounded-xl motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((k) => (
            <div key={k} className="h-28 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border" />
          ))}
        </div>
        <div className="h-96 bg-skeleton-base rounded-xl motion-safe:animate-pulse border border-border" />
      </div>
    </div>
  );
}

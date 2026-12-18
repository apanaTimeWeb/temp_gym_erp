import { useTranslations } from 'next-intl';

export default function AdminReportsCrossDomainOverviewLoading() {
  const t = useTranslations();
  return (
    <div
      className="space-y-4 p-4 sm:p-6"
      aria-busy="true"
      aria-label={t('reports_cross_domain_overview.accessibility.loading')}
    >
      <div className="h-20 w-full rounded-2xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-36 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse motion-safe:duration-base" />
        ))}
      </div>
    </div>
  );
}

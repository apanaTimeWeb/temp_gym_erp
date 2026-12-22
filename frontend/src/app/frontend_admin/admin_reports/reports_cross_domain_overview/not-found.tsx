import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';

export default function AdminReportsCrossDomainOverviewNotFound() {
  const t = useTranslations();
  return (
    <div className="space-y-3 p-6">
      <h1 className="text-xl font-semibold text-text-primary">
        {t('admin_navigation.AdminNavigation.reportsCatalog.notFoundTitle')}
      </h1>
      <p className="text-sm text-secondary">
        {t('admin_navigation.AdminNavigation.reportsCatalog.notFoundDescription')}
      </p>
      <Link
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-card px-4 text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
        href={ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.reportsRoot}
      >
        {t('admin_navigation.AdminNavigation.reportsCatalog.backToReports')}
      </Link>
    </div>
  );
}

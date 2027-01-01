"use client";
// RESPONSIBILITY: Renders domain-specific report catalog cards linking to owning report modules.
// DATA FLOW: ADMIN_REPORTS_CATALOG_LINKS → AdminReportsCrossDomainOverviewCatalogGrid → route navigation.

import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, FileBarChart, Layers } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ADMIN_REPORTS_CATALOG_LINKS } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/constants/AdminReportsCrossDomainOverviewConstants';

/** Navigation catalog grid linking each domain report card to its owning sub-module route. */
export default function AdminReportsCrossDomainOverviewCatalogGrid() {
  const t = useTranslations();

  return (
    <section
      className="space-y-4"
      aria-label={t('reports_cross_domain_overview.catalog.sectionAria')}
      data-testid="admin_reports_cross_domain_overview-catalog"
    >
      <h2 className="flex items-center gap-2 text-base font-bold text-text-primary">
        <Layers size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('reports_cross_domain_overview.catalog.heading')}</span>
      </h2>
      {ADMIN_REPORTS_CATALOG_LINKS.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-secondary" role="status">
          {t('reports_cross_domain_overview.catalog.empty')}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ADMIN_REPORTS_CATALOG_LINKS.map((report) => (
            <Link
              key={report.id}
              href={report.href}
              className="group flex min-h-11 flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-card hover:border-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="rounded-xl border border-border bg-surface-highlight p-2 text-text-primary group-hover:bg-surface-hover group-hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base">
                    <FileBarChart size={18} strokeWidth={2} aria-hidden="true" />
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-secondary group-hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base">
                    <span>{t('reports_cross_domain_overview.catalog.viewReport')}</span>
                    <ArrowUpRight size={18} strokeWidth={2} aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-text-primary group-hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base">
                    {t(report.titleKey)}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-secondary">
                    {t(report.descriptionKey)}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-secondary">
                <span className="font-medium text-secondary">{report.id.toUpperCase()}</span>
                <span className="flex items-center gap-1 font-semibold text-success-text">
                  <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('reports_cross_domain_overview.catalog.auditCompliant')}</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

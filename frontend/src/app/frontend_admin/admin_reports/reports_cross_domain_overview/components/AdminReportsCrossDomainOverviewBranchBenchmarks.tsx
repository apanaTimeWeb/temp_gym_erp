"use client";
// RESPONSIBILITY: Renders branch performance benchmarking cards linking to branch directory search.
// DATA FLOW: branchBenchmarks → AdminReportsCrossDomainOverviewBranchBenchmarks → route link cards.

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';
import {
  formatAdminReportsCompactCurrency,
  formatAdminReportsCount,
  formatAdminReportsPercent,
} from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/utils/AdminReportsCrossDomainOverviewFormatters';
import type { AdminReportsBranchBenchmark } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

interface AdminReportsCrossDomainOverviewBranchBenchmarksProps {
  readonly branches: readonly AdminReportsBranchBenchmark[];
  readonly currencyCode: string;
  readonly operatingFacilityCount: number;
}

/** Displays revenue, margin, occupancy, and member contribution per operating facility. */
export default function AdminReportsCrossDomainOverviewBranchBenchmarks({
  branches,
  currencyCode,
  operatingFacilityCount,
}: AdminReportsCrossDomainOverviewBranchBenchmarksProps) {
  const t = useTranslations('reports_cross_domain_overview');
  const locale = useLocale();
  const maxRevenueMinor = Math.max(1, ...branches.map((branch) => branch.revenueMinor));

  return (
    <div className="space-y-3 pt-2" data-testid="admin_reports_cross_domain_overview-branches">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">{t('branches.heading')}</h3>
        <span className="text-xs text-secondary tabular-nums">
          {t('branches.facilityCount', { count: formatAdminReportsCount(operatingFacilityCount, locale) })}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {branches.map((branch) => {
          const sharePercent = Math.min(100, Math.max(0, Math.round((branch.revenueMinor / maxRevenueMinor) * 100)));
          return (
            <Link
              key={branch.id}
              href={ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES.branchDirectorySearch(branch.name)}
              className="block min-h-11 space-y-2 rounded-xl border border-border bg-surface-highlight p-3.5 hover:border-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
              title={t('branches.viewBranchTitle', { name: branch.name })}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-bold text-text-primary">{branch.name}</span>
                <span className={`shrink-0 text-xs font-semibold tabular-nums ${branch.profitMarginPercent >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
                  {t('branches.netMargin', { percent: formatAdminReportsPercent(branch.profitMarginPercent, locale) })}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-secondary">
                  <span>{t('branches.monthlyRev')}</span>
                  <span className="font-semibold text-text-primary tabular-nums">
                    {formatAdminReportsCompactCurrency(branch.revenueMinor, currencyCode, locale)}
                  </span>
                </div>
                <progress
                  value={sharePercent}
                  max={100}
                  aria-label={t('branches.progressAria', { name: branch.name })}
                  className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-border [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-1 border-t border-border pt-1.5 text-xs text-secondary tabular-nums">
                <span>{t('branches.activeMembers', { count: formatAdminReportsCount(branch.activeMembers, locale) })}</span>
                <span className={`font-medium ${branch.netGrowth >= 0 ? 'text-success-text' : 'text-danger-text'}`}>
                  {t('branches.newGrowth', { count: formatAdminReportsCount(branch.netGrowth, locale, true) })}
                </span>
                <span>{t('branches.occupancyCap', { percent: formatAdminReportsPercent(branch.occupancyPercent, locale) })}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

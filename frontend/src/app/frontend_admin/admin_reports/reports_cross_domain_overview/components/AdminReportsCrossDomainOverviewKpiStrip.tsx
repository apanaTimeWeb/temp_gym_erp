"use client";
// RESPONSIBILITY: Renders executive KPI summary cards using locale-aware formatters and semantic tokens.
// DATA FLOW: AdminReportsExecutiveSummary → AdminReportsCrossDomainOverviewKpiStrip → formatted KPI tiles.

import { CalendarCheck, TrendingUp, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { displayValue } from '@/lib/display_value';
import {
  formatAdminReportsCount,
  formatAdminReportsCurrency,
  formatAdminReportsPercent,
} from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/utils/AdminReportsCrossDomainOverviewFormatters';
import type { AdminReportsExecutiveSummary } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/types/AdminReportsCrossDomainOverviewTypes';

interface AdminReportsCrossDomainOverviewKpiStripProps {
  readonly summary: AdminReportsExecutiveSummary;
}

/** Presents top-level financial, membership, and check-in KPIs for the executive overview. */
export default function AdminReportsCrossDomainOverviewKpiStrip({
  summary,
}: AdminReportsCrossDomainOverviewKpiStripProps) {
  const t = useTranslations('reports_cross_domain_overview');
  const locale = useLocale();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" data-testid="admin_reports_cross_domain_overview-kpi-strip">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-highlight p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('kpis.collectionsLabel')}
          </p>
          <p className="mt-1 text-xl font-bold text-success-text tabular-nums">
            {formatAdminReportsCurrency(summary.totalMonthlyCollectionsMinor, summary.currencyCode, locale)}
          </p>
          <p className="mt-0.5 text-xs text-secondary tabular-nums">
            {t('kpis.collectionsDelta', {
              percent: formatAdminReportsPercent(summary.collectionChangePercent, locale, true),
            })}
          </p>
        </div>
        <span className="shrink-0 rounded-xl border border-border bg-card p-2.5 text-success-text">
          <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-highlight p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('kpis.membersLabel')}
          </p>
          <p className="mt-1 text-xl font-bold text-text-primary tabular-nums">
            {t('kpis.membersValue', { count: formatAdminReportsCount(summary.activeMemberCount, locale) })}
          </p>
          <p className="mt-0.5 text-xs text-secondary tabular-nums">
            {t('kpis.membersDelta', { count: formatAdminReportsCount(summary.netNewMemberCount, locale, true) })}
          </p>
        </div>
        <span className="shrink-0 rounded-xl border border-border bg-card p-2.5 text-text-primary">
          <Users size={18} strokeWidth={2} aria-hidden="true" />
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-highlight p-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
            {t('kpis.checkInLabel')}
          </p>
          <p className="mt-1 text-xl font-bold text-text-primary tabular-nums">
            {t('kpis.checkInValue', { percent: formatAdminReportsPercent(summary.avgCheckInPercent, locale) })}
          </p>
          <p className="mt-0.5 text-xs text-secondary">
            {t('kpis.peakTime', { window: displayValue(summary.peakWindowLabel) })}
          </p>
        </div>
        <span className="shrink-0 rounded-xl border border-border bg-card p-2.5 text-info-text">
          <CalendarCheck size={18} strokeWidth={2} aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}

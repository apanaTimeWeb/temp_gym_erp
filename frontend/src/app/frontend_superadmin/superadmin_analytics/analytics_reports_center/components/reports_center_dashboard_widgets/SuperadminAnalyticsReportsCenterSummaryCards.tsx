// RESPONSIBILITY: Renders high-level KPI summary cards for monthly revenue, lost revenue, and tenant health score.
'use client';
import { Coins, HeartPulse, TrendingDown } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { formatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFormatCurrency';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterNumberFormatter';

import type { SuperadminAnalyticsReportsSummaryCardsProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/types/superadmin_analytics_reports_center_tab.types';

export function SuperadminAnalyticsReportsCenterSummaryCards({
  totalMRR,
  totalCancelledRevenue,
  cancellationsCount,
  avgHealthScore,
  healthDataLength,
  dateSuffix,
  incomeChangePercent,
  currency = 'INR',
}: SuperadminAnalyticsReportsSummaryCardsProps) {
  const t = useTranslations('superadmin_analytics_reports');
  const locale = useLocale();
  const suffix = dateSuffix ? ` · ${dateSuffix}` : '';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold uppercase tracking-wider text-text-secondary">
            {t('ui.current_monthly_income_f5480af1')}
            {suffix}
          </span>
          <span className="shrink-0 rounded-xl border border-border bg-primary-subtle p-2 text-primary-text">
            <Coins size={18} strokeWidth={2} aria-hidden="true" />
          </span>
        </div>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums sm:text-3xl">
          {formatCurrency(totalMRR, currency, locale)}
        </p>
        <p className="mt-2.5 border-t border-border pt-2 text-xs font-medium text-success-text">
          {incomeChangePercent === null
            ? t('ui.no_prior_period_comparison_7c3a1d5e')
            : t('ui.vs_prior_month_2a7c9e1d', {
                percent: `${incomeChangePercent > 0 ? '+' : ''}${incomeChangePercent}`,
              })}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold uppercase tracking-wider text-text-secondary">
            {t('ui.lost_income_4be3f735')}
            {suffix}
          </span>
          <span className="shrink-0 rounded-xl border border-border bg-danger-bg p-2 text-danger-text">
            <TrendingDown size={18} strokeWidth={2} aria-hidden="true" />
          </span>
        </div>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums sm:text-3xl">
          {formatCurrency(totalCancelledRevenue, currency, locale)}
        </p>
        <p className="mt-2.5 border-t border-border pt-2 text-xs font-medium text-danger-text tabular-nums">
          {formatNumber(cancellationsCount, locale)} {t('ui.tenants_cancelled_1754f602')}
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold uppercase tracking-wider text-text-secondary">
            {t('ui.avg_health_score_368517c1')}
            {suffix}
          </span>
          <span className="shrink-0 rounded-xl border border-border bg-success-bg p-2 text-success-text">
            <HeartPulse size={18} strokeWidth={2} aria-hidden="true" />
          </span>
        </div>
        <p className="text-2xl font-extrabold text-text-primary tabular-nums sm:text-3xl">
          {formatNumber(avgHealthScore, locale)}
          {t('ui.100_36d3d20a')}
        </p>
        <p className="mt-2.5 border-t border-border pt-2 text-xs font-medium text-text-secondary tabular-nums">
          {t('ui.across_810f43f3')} {formatNumber(healthDataLength, locale)} {t('ui.active_tenants_cf945827')}
        </p>
      </div>
    </div>
  );
}

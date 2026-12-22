// RESPONSIBILITY: Renders Branch Performance Benchmarking cards from live summary data.
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Target, TrendingUp, Award } from 'lucide-react';

import ManagerReportsOverviewEmptyState from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewEmptyState';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import { ManagerReportsOverviewFormatPercent } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewFormatters';

export function ManagerReportsOverviewBenchmarkingChart() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const locale = useLocale();
  const { summary } = useManagerReportsOverviewLogic();
  const benchmarks = summary?.benchmarks ?? [];

  if (benchmarks.length === 0) {
    return <ManagerReportsOverviewEmptyState />;
  }

  const avgTargetScore = benchmarks.reduce((sum, metric) => sum + metric.percentage, 0) / benchmarks.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-border pb-4">
        <div>
          <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
            <Target size={18} strokeWidth={2} className="text-primary" aria-hidden="true" />
            <span>{t('BENCHMARK_CHART_TITLE')}</span>
          </h2>
          <p className="text-xs text-text-secondary mt-1">
            {t('BENCHMARK_CHART_SUBTITLE')}
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-success-bg border border-success rounded-lg text-xs font-semibold text-success-text">
          <Award size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('BENCHMARK_CHART_AVG_SCORE_BADGE', { score: ManagerReportsOverviewFormatPercent(avgTargetScore, locale) })}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {benchmarks.map((metric) => (
          <div
            key={metric.title}
            className="p-4 bg-input border border-border rounded-xl space-y-3 hover:border-primary motion-safe:transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                {metric.title}
              </span>
              <span className="flex items-center gap-1 text-xs font-semibold text-success-text bg-success-bg px-2 py-0.5 rounded-md shrink-0">
                <TrendingUp size={18} strokeWidth={2} aria-hidden="true" />
                {metric.delta}
              </span>
            </div>

            <div className="flex items-baseline justify-between">
              <div>
                <p className="text-xl font-bold text-text-primary">{metric.actual}</p>
                <p className="text-xs text-text-secondary">{t('BENCHMARK_TARGET_LABEL', { target: metric.target })}</p>
              </div>
              <span className="text-sm font-extrabold text-primary-text">{ManagerReportsOverviewFormatPercent(metric.percentage, locale)}</span>
            </div>

            <progress
              value={Math.min(100, metric.percentage)}
              max={100}
              aria-label={metric.title}
              className="w-full h-2 overflow-hidden rounded-full bg-surface-highlight accent-primary"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default ManagerReportsOverviewBenchmarkingChart;

// RESPONSIBILITY: Renders LTV and CAC secondary analytics metric cards using multi-currency-safe icons and semantic tokens.
'use client';

import { Activity, Coins } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAnalyticsSecondaryMetricsProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_secondary_metrics.types';

/**
 * @description Renders LTV and CAC cards with localized ratio helper text.
 * @dependencies Consumes prepared view-models and semantic tokens only.
 * @edge-case Renders ratio multiplier suffix only when CAC > 0 produced helperValue.
 */
export function SuperadminAnalyticsDashboardSecondaryMetrics({
  metrics,
}: SuperadminAnalyticsSecondaryMetricsProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section className="grid grid-cols-1 gap-5 md:grid-cols-2" aria-label={t('ui.secondary_analytics_metrics')}>
      {metrics.map((metric) => {
        const Icon = metric.icon === 'activity' ? Activity : Coins;
        const label = t(metric.labelKey);
        const isSuccess = metric.tone === 'success';
        return (
          <article key={metric.key} className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="mb-2 flex items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${
                  isSuccess ? 'bg-success-bg' : 'bg-warning-bg'
                }`}
                aria-hidden="true"
              >
                <Icon size={18} className={isSuccess ? 'text-success-text' : 'text-warning-text'} strokeWidth={2} />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary break-words">
                {label}
              </span>
            </div>
            <p className="mt-3 text-kpi font-bold text-text-primary tabular-nums">{metric.value}</p>
            <p className="mt-2 border-t border-border pt-2.5 text-xs font-medium text-text-secondary">
              {metric.helperValue
                ? `${t(metric.helperKey)} ${metric.helperValue}${t('ui.x_cedfd68')}`
                : metric.key === 'cac'
                  ? `${t(metric.helperKey)} —`
                  : t(metric.helperKey)}
            </p>
          </article>
        );
      })}
    </section>
  );
}

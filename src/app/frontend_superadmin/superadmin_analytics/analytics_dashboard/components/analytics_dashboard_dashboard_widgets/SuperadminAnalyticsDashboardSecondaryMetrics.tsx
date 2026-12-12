// RESPONSIBILITY: Renders the secondary analytics metrics from the feature view-model with semantic theme tokens.
'use client';
import { Activity, IndianRupee } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAnalyticsSecondaryMetricsProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_secondary_metrics.types';

/**
 * @description Renders LTV and CAC cards, including their localized helper values.
 * @dependencies Receives a prepared view-model; owns no calculation, currency, or API logic.
 * @edge-case The helper value row renders only when a helper value is present.
 */
export function SuperadminAnalyticsDashboardSecondaryMetrics({ metrics }: SuperadminAnalyticsSecondaryMetricsProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section className="grid grid-cols-1 gap-5 md:grid-cols-2" aria-label={t('ui.secondary_analytics_metrics')}>
      {metrics.map((metric) => {
        const Icon = metric.icon === 'activity' ? Activity : IndianRupee;
        const label = t(metric.labelKey);
        const isSuccess = metric.tone === 'success';
        return (
          <article key={metric.key} className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div className="mb-2 flex items-center gap-3">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl border border-border ${isSuccess ? 'bg-success-bg' : 'bg-warning-bg'}`} aria-hidden="true">
                <Icon size={18} className={isSuccess ? 'text-success' : 'text-warning'} strokeWidth={2} />
              </div>
              <span className="text-xs font-semibold uppercase tracking-wider text-secondary">{label}</span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-text-primary tabular-nums sm:text-3xl">{metric.value}</p>
            <p className="mt-2 border-t border-border pt-2.5 text-xs font-medium text-secondary">
              {metric.helperValue ? `${t(metric.helperKey)} ${metric.helperValue}${t('ui.x_cedfd68')}` : t(metric.helperKey)}
            </p>
          </article>
        );
      })}
    </section>
  );
}

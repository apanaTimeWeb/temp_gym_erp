// RESPONSIBILITY: Renders the read-only analytics KPI cards from the feature view-model using semantic theme tokens only.
'use client';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAnalyticsKpiGridProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_kpi_grid.types';

/**
 * @description Renders one KPI article per view-model card without owning any calculation.
 * @dependencies Receives the prepared KPI view-model; no API, query, or currency logic lives here.
 * @edge-case Missing delta values render no trend row instead of an invented trend.
 */
export function SuperadminAnalyticsDashboardKpiGrid({ cards }: SuperadminAnalyticsKpiGridProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" aria-label={t('ui.analytics_key_performance_indicators')}>
      {cards.map((card) => {
        const Icon = card.icon;
        const DeltaIcon = (() => {
          if (card.deltaDirection === 'up') return ArrowUp;
          if (card.deltaDirection === 'down') return ArrowDown;
          return null;
        })();
        const deltaColor = (() => {
          if (card.deltaTone === 'success') return 'text-success-text';
          if (card.deltaTone === 'danger') return 'text-danger-text';
          return 'text-secondary';
        })();
        return (
          <article key={card.key} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base hover:border-border-focus">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-secondary">{card.label}</span>
                <p className="mt-2 text-2xl font-extrabold text-text-primary tabular-nums">{card.value}</p>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border ${card.iconBgClass}`} aria-hidden="true">
                <Icon size={18} className={card.iconColorClass} strokeWidth={2} />
              </div>
            </div>
            {card.delta ? (
              <p className={`mt-3 flex items-center gap-1 border-t border-border pt-2.5 text-xs font-medium ${deltaColor}`}>
                {DeltaIcon ? <DeltaIcon size={14} strokeWidth={2} aria-hidden="true" /> : null}
                <span>{card.delta}</span>
              </p>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}

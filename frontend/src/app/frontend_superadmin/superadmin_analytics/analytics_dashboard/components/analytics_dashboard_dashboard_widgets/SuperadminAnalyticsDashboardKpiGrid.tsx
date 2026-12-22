// RESPONSIBILITY: Renders analytics KPI cards from the prepared view-model using semantic design tokens.
'use client';

import { ArrowDown, ArrowUp } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAnalyticsKpiGridProps } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_kpi_grid.types';

function resolveDeltaColor(tone: 'neutral' | 'success' | 'danger' | undefined): string {
  if (tone === 'success') return 'text-success-text';
  if (tone === 'danger') return 'text-danger-text';
  return 'text-text-secondary';
}

/**
 * @description Renders responsive KPI cards without owning calculations or API calls.
 * @dependencies Receives prepared KPI card view-models from useSuperadminAnalyticsDashboardKpiViewModel.
 * @edge-case Omits trend footer when delta is undefined.
 */
export function SuperadminAnalyticsDashboardKpiGrid({ cards }: SuperadminAnalyticsKpiGridProps) {
  const t = useTranslations('superadmin_analytics');
  return (
    <section
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
      aria-label={t('ui.analytics_key_performance_indicators')}
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const deltaColor = resolveDeltaColor(card.deltaTone);
        return (
          <article
            key={card.key}
            className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors motion-safe:duration-base hover:border-border-focus min-w-0"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <span className="block text-xs font-semibold uppercase tracking-wider text-text-secondary break-words">
                  {card.label}
                </span>
                <p className="mt-2 text-kpi font-bold text-text-primary tabular-nums">{card.value}</p>
              </div>
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border ${card.iconBgClass}`}
                aria-hidden="true"
              >
                <Icon size={18} className={card.iconColorClass} strokeWidth={2} />
              </div>
            </div>
            {card.delta ? (
              <p className={`mt-3 flex items-center gap-1 border-t border-border pt-2.5 text-xs font-medium ${deltaColor}`}>
                {card.deltaDirection === 'up' && <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />}
                {card.deltaDirection === 'down' && <ArrowDown size={18} strokeWidth={2} aria-hidden="true" />}
                <span>{card.delta}</span>
              </p>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}

// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryKPIs's feature UI with independent loading and error retry states.
'use client';

import { AlertTriangle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { MANAGER_CHURN_RECOVERY_KPI_CARDS } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_churn_recovery_kpi.constants';
import type { ManagerCommunicationsCampaignsChurnRecoveryKPIsProps } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_campaigns_churn_recovery_kpis.types';

/** @description 4 KPI stat cards for Churn Recovery — Total Churned, Churned This Month, Recovery Rate, Avg Days Since Exit. @dependencies Local constants and locale-aware formatters. @edge-case Shows isolated Retry banner when KPI query fails without blocking the members table; preserves 0 values cleanly. */
export default function ManagerCommunicationsCampaignsChurnRecoveryKPIs({
  kpis,
  isLoading = false,
  isError = false,
  errorMessage,
  onRetry,
}: ManagerCommunicationsCampaignsChurnRecoveryKPIsProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();

  if (isError && !kpis) {
    return (
      <section
        role="alert"
        data-testid="manager_communications-managerchurnrecoverykpis-error"
        className="rounded-2xl border border-danger bg-danger-bg px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2 text-sm text-danger-text font-medium">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span>{errorMessage || t('COPY_CHURN_KPI_ERROR')}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            data-testid="manager_communications-managerchurnrecoverykpis-retry"
            className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page self-start sm:self-auto"
          >
            {t('COPY_RETRY')}
          </button>
        )}
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {MANAGER_CHURN_RECOVERY_KPI_CARDS.map((card) => {
        const Icon = card.icon;
        const value = !isLoading && kpis ? Number(kpis[card.key]) : null;
        const formattedValue = value === null ? null : card.format(value, locale);
        const displayMetric = formattedValue === null
          ? null
          : 'unitKey' in card
            ? t(card.unitKey, { days: formattedValue })
            : formattedValue;

        return (
          <div
            key={card.key}
            className="relative overflow-hidden bg-card border border-border rounded-2xl p-4 flex flex-col gap-3 shadow-card motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5"
          >
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
                {t(card.labelKey)}
              </span>
              <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${card.iconBg}`}>
                <Icon size={18} strokeWidth={2} className={card.iconColor} aria-hidden="true" />
              </div>
            </div>
            {displayMetric === null ? (
              <div className="h-8 w-24 bg-skeleton-base rounded motion-safe:animate-pulse" />
            ) : (
              <span className="text-kpi font-bold text-text-primary">
                {displayMetric}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

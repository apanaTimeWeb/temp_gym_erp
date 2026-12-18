// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryKPIs's feature UI and orchestrates presentation through module-owned constants/formatters.
'use client';

import { useLocale, useTranslations } from 'next-intl';
import { MANAGER_CHURN_RECOVERY_KPI_CARDS } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_churn_recovery_kpi.constants';
import type { ManagerCommunicationsCampaignsChurnRecoveryKPIsProps } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_campaigns_churn_recovery_kpis.types';

/** @description 4 KPI stat cards for the Churn Recovery tab — Total Churned, Churned This Month, Recovery Rate, Avg Days Since Exit. @dependencies Local constants and locale-aware formatters. @edge-case Renders skeleton placeholders cleanly while KPIs are loading. */
export default function ManagerCommunicationsCampaignsChurnRecoveryKPIs({ kpis }: ManagerCommunicationsCampaignsChurnRecoveryKPIsProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {MANAGER_CHURN_RECOVERY_KPI_CARDS.map((card) => {
        const Icon = card.icon;
        const value = kpis ? Number(kpis[card.key]) : null;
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
            <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-info to-transparent" />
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

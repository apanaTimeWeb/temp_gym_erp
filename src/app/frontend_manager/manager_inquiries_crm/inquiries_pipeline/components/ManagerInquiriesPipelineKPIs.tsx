"use client";
// RESPONSIBILITY: Renders ManagerInquiriesPipelineKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
import { RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/constants/manager_inquiries_pipeline_kpi.constants';
import { useManagerInquiriesPipelineLogic } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineLogic';
import { ManagerInquiriesPipelineFormatNumber } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/utils/ManagerInquiriesPipelineFormatters';

/** @description Renders KPI summary cards with loading skeletons, explicit error recovery, and filter toggle behavior. */
export default function ManagerInquiriesPipelineKPIs() {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
  const locale = useLocale();
  const { stats, statsPending, statsError, isPending, dateFilter, statusFilter, setStatusFilter, refresh } = useManagerInquiriesPipelineLogic();

  if ((isPending || statsPending) && !stats) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4" aria-busy="true" aria-label={t('COPY_INQUIRIES')}>
        {[1, 2, 3, 4].map((skeletonCard) => (
          <div key={`skeleton-card-${skeletonCard}`} className="bg-card rounded-xl p-4 shadow-card border border-border flex items-center gap-3 motion-safe:animate-pulse">
            <div className="w-10 h-10 rounded-xl bg-skeleton-base" />
            <div className="space-y-2">
              <div className="h-3 w-20 bg-skeleton-base rounded" />
              <div className="h-5 w-10 bg-skeleton-base rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (statsError && !stats) {
    return (
      <div role="alert" data-testid="manager_inquiries-kpis-error" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-medium text-danger-text">
          {ManagerInfrastructureGetErrorMessage(statsError, t('COPY_ERROR_LOAD_KPIS'))}
        </p>
        <button
          type="button"
          onClick={() => void refresh()}
          data-testid="manager_inquiries-kpis-retry"
          className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_TRY_AGAIN')}</span>
        </button>
      </div>
    );
  }

  if (!stats) return null;

  const getKpiLabel = (item: (typeof MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG)[number]) => {
    if (item.key === 'total') {
      if (dateFilter === 'this_month') return t('KPI_TOTAL_THIS_MONTH');
      if (dateFilter === 'last_month') return t('KPI_TOTAL_LAST_MONTH');
      if (dateFilter === 'last_3_months') return t('KPI_TOTAL_LAST_3M');
      if (dateFilter === 'this_year') return t('KPI_TOTAL_THIS_YEAR');
    }
    return t(item.labelKey);
  };

  const kpiFilterMap: Record<string, string> = {
    total: 'All',
    new: 'NEW',
    followUp: 'FOLLOW_UP',
    converted: 'CONVERTED',
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {MANAGER_INQUIRIES_PIPELINE_KPI_CONFIG.map((item) => {
        const targetStatus = kpiFilterMap[item.key] || 'All';
        const isActive = statusFilter === targetStatus;
        const accent = item.color.includes('success')
          ? { border: 'border-border hover:border-success', topBar: 'from-success via-success-bg to-transparent', glow: 'bg-success-bg', strokeColor: 'text-success-text' }
          : item.color.includes('warning')
            ? { border: 'border-border hover:border-warning', topBar: 'from-warning via-warning-bg to-transparent', glow: 'bg-warning-bg', strokeColor: 'text-warning-text' }
            : item.color.includes('info')
              ? { border: 'border-border hover:border-info', topBar: 'from-info via-info-bg to-transparent', glow: 'bg-info-bg', strokeColor: 'text-info-text' }
              : { border: 'border-border hover:border-primary', topBar: 'from-primary via-primary-subtle to-transparent', glow: 'bg-primary-subtle', strokeColor: 'text-primary-text' };
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => setStatusFilter(isActive && targetStatus !== 'All' ? 'All' : targetStatus)}
            className={`relative overflow-hidden rounded-2xl p-5 shadow-card border bg-card text-start flex items-start justify-between gap-3 motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              isActive && targetStatus !== 'All' ? 'border-primary ring-2 ring-focus-ring' : accent.border
            }`}
          >
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${accent.topBar}`} />
            <span aria-hidden="true" className={`pointer-events-none absolute -end-6 -bottom-6 h-20 w-20 rounded-full blur-2xl opacity-20 ${accent.glow}`} />
            <svg aria-hidden="true" viewBox="0 0 150 45" className={`pointer-events-none absolute bottom-0 end-0 h-12 w-28 opacity-20 ${accent.strokeColor}`}>
              <path d="M0 38 Q25 32 45 26 T90 18 T130 12 T150 6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <div className="relative min-w-0 flex-1">
              <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider break-words">{getKpiLabel(item)}</p>
              <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">{ManagerInquiriesPipelineFormatNumber(stats[item.key], locale)}</p>
            </div>
            <div className={`relative w-10 h-10 rounded-xl border border-border ${item.bg} flex items-center justify-center shrink-0 shadow-card`}>
              <item.icon size={18} strokeWidth={2} className={item.color} aria-hidden="true" />
            </div>
          </button>
        );
      })}
    </div>
  );
}

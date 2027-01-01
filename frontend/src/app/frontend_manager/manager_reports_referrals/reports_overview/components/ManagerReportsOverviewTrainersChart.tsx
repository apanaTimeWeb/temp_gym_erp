// RESPONSIBILITY: Renders the Trainer Performance summary card for Reports Overview; state remains in module-owned logic hook.
'use client';

import { Users, Award, DollarSign, CalendarCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import { ManagerReportsOverviewFormatCurrency, ManagerReportsOverviewFormatNumber, ManagerReportsOverviewFormatPercent } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewFormatters';

export function ManagerReportsOverviewTrainersChart() {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const locale = useLocale();
  const formatReportCurrency = (value: number) => ManagerReportsOverviewFormatCurrency(value, ManagerEnvConfig.currencyCode, locale);
  const { summary } = useManagerReportsOverviewLogic();
  const trainers = summary?.trainerPerformance ?? [];

  const totalSessions = trainers.reduce((acc, item) => acc + item.sessionsCompleted, 0);
  const totalRevenue = trainers.reduce((acc, item) => acc + item.revenueGenerated, 0);
  const avgCompletion = trainers.length ? Math.round(trainers.reduce((acc, item) => acc + item.completionRate, 0) / trainers.length) : 0;
  const totalClients = trainers.reduce((acc, item) => acc + item.activeClients, 0);

  return (
    <div className="space-y-6" data-testid="manager_reports-trainers-chart-region">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary">{t('TRAINER_CHART_TITLE')}</h2>
          <p className="text-xs text-text-secondary mt-0.5">{t('TRAINER_CHART_SUBTITLE')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3 shadow-card">
          <div className="w-10 h-10 rounded-xl bg-primary-subtle text-primary-text border border-border flex items-center justify-center shrink-0">
            <Users size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-secondary font-medium">{t('TRAINER_KPI_ACTIVE_CLIENTS')}</p>
            <p className="text-xl font-extrabold tabular-nums text-text-primary">{ManagerReportsOverviewFormatNumber(totalClients, locale)}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3 shadow-card">
          <div className="w-10 h-10 rounded-xl bg-info-bg text-info-text border border-border flex items-center justify-center shrink-0">
            <CalendarCheck size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-secondary font-medium">{t('TRAINER_KPI_SESSIONS_CONDUCTED')}</p>
            <p className="text-xl font-extrabold tabular-nums text-text-primary">{ManagerReportsOverviewFormatNumber(totalSessions, locale)}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3 shadow-card">
          <div className="w-10 h-10 rounded-xl bg-success-bg text-success-text border border-border flex items-center justify-center shrink-0">
            <Award size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-secondary font-medium">{t('TRAINER_KPI_AVG_COMPLETION')}</p>
            <p className="text-xl font-extrabold tabular-nums text-text-primary">{ManagerReportsOverviewFormatPercent(avgCompletion, locale)}</p>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-card border border-border flex items-center gap-3 shadow-card">
          <div className="w-10 h-10 rounded-xl bg-warning-bg text-warning-text border border-border flex items-center justify-center shrink-0">
            <DollarSign size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-secondary font-medium">{t('TRAINER_KPI_PT_REVENUE')}</p>
            <p className="text-xl font-extrabold tabular-nums text-success-text">{formatReportCurrency(totalRevenue)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}


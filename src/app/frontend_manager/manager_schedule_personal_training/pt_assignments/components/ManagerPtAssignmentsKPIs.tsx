// RESPONSIBILITY: Renders ManagerPtAssignmentsKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';

import { AlertCircle, CalendarCheck, TrendingUp, Users } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useDateRangeSuffix } from '@/lib/useDateRangeSuffix';

import { ManagerEnvConfig } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureEnvConfig';
import type { ManagerPtAssignmentsKPIsProps } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments_kpis.types';
import { ManagerPtAssignmentsFormatCurrency } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsFormatters';

/** @description Renders the top-level KPI stat cards for the PT Dashboard. */
export default function ManagerPtAssignmentsKPIs({ kpis }: ManagerPtAssignmentsKPIsProps) {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const locale = useLocale();
  const dateSuffix = useDateRangeSuffix();
  if (!kpis) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-primary">
        <div className="flex items-center gap-3 mb-3">
          <div className="p-2 bg-primary-subtle rounded-xl border border-border shrink-0">
            <Users size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {t('TEXT_KPI_ACTIVE_PT_MEMBERS', { suffix: dateSuffix })}
          </span>
        </div>
        <div className="text-2xl font-extrabold tabular-nums text-text-primary">
          {kpis.totalActiveAssignments}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-primary">
        <div className="flex items-center gap-3 mb-3">
          <div data-testid="manager_pt-manager-pt-main-status-1" className="p-2 bg-success-bg rounded-xl border border-border shrink-0">
            <CalendarCheck size={18} strokeWidth={2} className="text-success-text" data-testid="manager_pt-managerptkpis-interactive" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {t('TEXT_KPI_SESSIONS_TODAY', { suffix: dateSuffix })}
          </span>
        </div>
        <div className="text-2xl font-extrabold tabular-nums text-text-primary">
          {kpis.sessionsScheduledToday}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-primary">
        <div className="flex items-center gap-3 mb-3">
          <div data-testid="manager_pt-manager-pt-main-status-2" className="p-2 bg-warning-bg rounded-xl border border-border shrink-0">
            <AlertCircle size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {t('TEXT_KPI_EXPIRING_PACKAGES', { suffix: dateSuffix })}
          </span>
        </div>
        <div className="text-2xl font-extrabold tabular-nums text-text-primary">
          {kpis.packagesExpiringSoon}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:transition-colors hover:border-primary">
        <div className="flex items-center gap-3 mb-3">
          <div data-testid="manager_pt-manager-pt-main-status-3" className="p-2 bg-info-bg rounded-xl border border-border shrink-0">
            <TrendingUp size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
          </div>
          <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {t('TEXT_KPI_MONTHLY_PT_REVENUE', { suffix: dateSuffix })}
          </span>
        </div>
        <div className="text-2xl font-bold tabular-nums text-text-primary">
          {ManagerPtAssignmentsFormatCurrency(kpis.monthlyPtRevenue, ManagerEnvConfig.currencyCode, locale)}
        </div>
      </div>
    </div>
  );
}

// RESPONSIBILITY: Renders ManagerMembersDirectoryKPIs's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useLocale, useTranslations } from 'next-intl';
import { RefreshCw, ShieldAlert } from 'lucide-react';

import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalGetErrorMessage';
import { MANAGER_MEMBERS_DIRECTORY_KPI_CONFIG } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory_kpi.constants';
import { useFetchMemberStats } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryQueries';
import { useManagerMembersDirectoryLogic } from '@/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryLogic';
import { ManagerMembersDirectoryFormatNumber } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryFormatters';

/** @description Renders the five KPI stat cards (Total, Active, Pending, Expired, Blacklisted) for the Members module. */
export default function ManagerMembersDirectoryKPIs() {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const locale = useLocale();
  const { data: stats, isPending, isError, error, refetch } = useFetchMemberStats();
  const { statusFilter, setStatusFilter } = useManagerMembersDirectoryLogic();

  if (isError && !stats) {
    return (
      <div role="alert" data-testid="manager_members-kpis-error" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm font-medium text-danger-text">
          {ManagerInfrastructureGetErrorMessage(error, t('COPY_ERROR_LOAD_KPIS'))}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          data-testid="manager_members-kpis-retry"
          className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('COPY_RETRY')}</span>
        </button>
      </div>
    );
  }

  const kpiFilterStatusMap: Record<string, string> = {
    total: 'All',
    active: 'ACTIVE',
    pending: 'PENDING',
    expired: 'EXPIRED',
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
      {MANAGER_MEMBERS_DIRECTORY_KPI_CONFIG.map((s) => {
        const targetStatus = kpiFilterStatusMap[s.key] || 'All';
        const isActive = statusFilter === targetStatus;
        const borderTone = s.color.includes('success')
          ? 'border-success hover:border-success'
          : s.color.includes('warning')
            ? 'border-warning hover:border-warning'
            : s.color.includes('danger')
              ? 'border-danger hover:border-danger'
              : 'border-border hover:border-primary';
        return (
          <button
            key={s.labelKey}
            type="button"
            onClick={() => setStatusFilter(isActive && targetStatus !== 'All' ? 'All' : targetStatus)}
            className={`relative overflow-hidden rounded-2xl bg-card p-4 sm:p-5 shadow-card border text-start flex items-start justify-between gap-3 motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
              isActive && targetStatus !== 'All' ? 'border-primary ring-2 ring-focus-ring' : borderTone
            }`}
          >
            <div className="relative min-w-0 flex-1">
              <p className="text-xs text-text-secondary font-semibold uppercase tracking-wider">{t(s.labelKey)}</p>
              {isPending ? (
                <div aria-label={t("COPY_LOADING")} className="h-7 w-16 rounded bg-skeleton-base motion-safe:animate-pulse mt-1.5" />
              ) : isError || !stats ? (
                <p className="text-sm text-danger-text mt-1.5" role="status">{t("TEXT_GENERIC_ERROR")}</p>
              ) : (
                <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">{ManagerMembersDirectoryFormatNumber(stats[s.key], locale)}</p>
              )}
            </div>
            <div className={`relative w-10 h-10 rounded-xl border border-border ${s.bg} flex items-center justify-center shrink-0 shadow-card`}>
              <s.icon size={18} strokeWidth={2} className={s.color.replace('text-primary', 'text-primary-text')} aria-hidden="true" />
            </div>
          </button>
        );
      })}
      <button
        type="button"
        onClick={() => setStatusFilter(statusFilter === 'SUSPENDED' ? 'All' : 'SUSPENDED')}
        className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 shadow-card border text-start flex items-start justify-between gap-3 motion-safe:transition-colors motion-safe:transition-transform motion-safe:duration-base motion-safe:hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring bg-card ${
          statusFilter === 'SUSPENDED' || statusFilter === 'BANNED' ? 'border-danger ring-2 ring-danger' : 'border-danger hover:border-danger'
        }`}
        aria-label={t('COPY_FILTER_BLACKLISTED')}
      >
        <div className="relative min-w-0 flex-1">
          <p className="text-xs text-danger-text font-semibold uppercase tracking-wider">{t('COPY_BLACKLISTED')}</p>
          {isPending ? (
            <div aria-label={t("COPY_LOADING")} className="h-7 w-16 rounded bg-skeleton-base motion-safe:animate-pulse mt-1.5" />
          ) : isError || !stats ? (
            <p className="text-sm text-danger-text mt-1.5" role="status">{t("TEXT_GENERIC_ERROR")}</p>
          ) : (
            <p className="text-kpi font-extrabold text-text-primary tabular-nums mt-1.5">{ManagerMembersDirectoryFormatNumber(stats.blacklisted ?? 0, locale)}</p>
          )}
        </div>
        <div className="relative w-10 h-10 rounded-xl border border-danger bg-danger-bg flex items-center justify-center shrink-0 shadow-card">
          <ShieldAlert size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
        </div>
      </button>
    </div>
  );
}

"use client";
// RESPONSIBILITY: Renders summary KPI cards with accessible filter toggles and semantic design tokens.
import { useTranslations } from 'next-intl';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileTrainerInfrastructureSkeletonBlock';
import {
  TRAINER_MEMBERS_MEMBER_KPI_FILTERS,
  TRAINER_MEMBERS_MEMBER_KPI_PRESENTATION,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileConstants';
import { useTrainerMembersFilters } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileFilters';
import { useTrainerMembersMemberStatsQuery } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileQuery';

// DATA FLOW: TanStack Query -> TrainerMembersKPIs -> translated semantic KPI filter cards.

const KPI_STRIP_CLASSES: Record<string, { bar: string; stroke: string }> = {
  total: { bar: 'bg-info', stroke: 'stroke-info' },
  active: { bar: 'bg-success', stroke: 'stroke-success' },
  pending: { bar: 'bg-warning', stroke: 'stroke-warning' },
  expired: { bar: 'bg-danger', stroke: 'stroke-danger' },
};

/**
 * Renders interactive KPI filter summary cards using module-owned statistics and semantic tokens.
 */
export default function TrainerMembersKPIs() {
  const t = useTranslations('TRAINER_MEMBERS');
  const statsQuery = useTrainerMembersMemberStatsQuery();
  const { data: stats, isPending, isError, refetch } = statsQuery;
  const { statusFilter, setStatusFilter } = useTrainerMembersFilters();

  const valuesByKey = {
    total: stats?.total ?? 0,
    active: stats?.active ?? 0,
    pending: stats?.pending ?? 0,
    expired: stats?.expired ?? 0,
  } as const;
  const cards = TRAINER_MEMBERS_MEMBER_KPI_FILTERS.map((filter) => ({
    ...filter,
    ...TRAINER_MEMBERS_MEMBER_KPI_PRESENTATION[filter.key],
    value: valuesByKey[filter.key],
  }));

  if (isError) {
    return (
      <div role="alert" className="mb-6 rounded-xl border border-border bg-danger-bg p-4 text-sm text-danger-text" data-testid="trainer_members-kpis-error">
        <p>{t('TEXT_UNABLE_TO_LOAD_MEMBER_STATISTICS')}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-2 min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
        >
          {t('TEXT_RETRY')}
        </button>
      </div>
    );
  }

  if (isPending || !stats) {
    return (
      <div className="grid grid-cols-1 gap-4 mb-6 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label={t('TEXT_LOADING_MEMBER_STATISTICS')} data-testid="trainer_members-kpis-loading">
        {cards.map(({ key }) => (
          <TrainerInfrastructureSkeletonBlock key={key} className="h-28 rounded-2xl border border-border" testId={`trainer-members-kpis-loading-card-${key}`} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 mb-6 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label={t('TEXT_MEMBER_STATUS_FILTERS')}>
      {cards.map(({ key, filterValue, labelKey, value, icon: Icon, color, bg }) => {
        const isActive = statusFilter === filterValue;
        const accent = KPI_STRIP_CLASSES[key] ?? KPI_STRIP_CLASSES.total!;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isActive}
            aria-label={t('TEXT_FILTER_MEMBERS_BY_STATUS', { status: t(labelKey as never) })}
            onClick={() => setStatusFilter(filterValue)}
            data-testid={`trainer_members-kpi-${key}-filter`}
            className={`relative overflow-hidden min-w-0 min-h-11 text-start bg-card rounded-2xl p-5 border shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
              isActive ? 'border-primary ring-2 ring-primary' : 'border-border hover:border-border-hover'
            }`}
          >
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.bar}`} />
            <svg aria-hidden="true" viewBox="0 0 150 45" className="pointer-events-none absolute bottom-0 right-0 h-14 w-32 opacity-20">
              <path d="M0 36 Q28 30 56 24 T106 16 T150 8" fill="none" className={accent.stroke} strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <div className="relative flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider line-clamp-2">{t(labelKey as never)}</p>
              <div className={`p-2.5 rounded-xl border border-border shrink-0 flex items-center justify-center ${bg} ${color}`}>
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
              </div>
            </div>
            <p className="relative text-kpi font-extrabold text-text-primary tabular-nums mt-2">{value}</p>
          </button>
        );
      })}
    </div>
  );
}

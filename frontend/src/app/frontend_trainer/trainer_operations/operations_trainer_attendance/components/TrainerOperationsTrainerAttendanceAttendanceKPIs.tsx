"use client";
// RESPONSIBILITY: Renders the top KPI stat cards for the Attendance module (total, member, staff check-ins).
// DATA FLOW: props (from useTrainerAttendanceStatsQuery via TrainerAttendanceMain) → display only
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/components/TrainerOperationsTrainerAttendanceTrainerInfrastructureSkeletonBlock';

import { TRAINER_ATTENDANCE_KPI_PRESENTATION } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceConstants';

import type { TrainerAttendanceKPIsProps } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceKPIsProps';







/**
 * @description Renders the top KPI stat cards for the Attendance module (total, member, staff check-ins).
 * @dependencies props (from useTrainerAttendanceStatsQuery via TrainerAttendanceMain) → display only
 * @edge-case Preserves the owning feature’s loading, empty, error, permission, and recovery behavior instead of inventing fallback business data.
 */
/**
 * @description Renders read-only KPI summaries for the attendance feature using module-owned derived data and semantic design tokens.
 * @dependencies Uses only documented attendance module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves documented loading, empty, error, accessibility, responsive, and recovery behavior without inventing business fallbacks.
 */
export default function TrainerAttendanceKPIs({ stats, isPending, isError, onRetry }: TrainerAttendanceKPIsProps) {
  const t = useTranslations('TRAINER_ATTENDANCE');
  const searchParams = useSearchParams();
  const range = searchParams.get('range') || 'this_month';

  const getKpiTitle = (configKey: string, defaultLabelKey: string) => {
    if (configKey === 'totalCheckIns') {
      if (range === 'last_month') return t('TEXT_CHECK_INS_LAST_MONTH');
      if (range === 'last_3_months') return t('TEXT_CHECK_INS_LAST_3_MONTHS');
      if (range === 'this_month') return t('TEXT_CHECK_INS_THIS_MONTH');
      if (range === 'this_year') return t('TEXT_CHECK_INS_THIS_YEAR');
      if (range === 'custom') return t('TEXT_TOTAL_CHECK_INS_PERIOD');
      return t('TEXT_CHECK_INS_THIS_MONTH');
    }
    return t(defaultLabelKey);
  };

  if (isPending) return <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-busy="true" aria-label={t('TEXT_TODAY_ATTENDANCE_KPIS')}>{[0, 1, 2].map((index) => <TrainerInfrastructureSkeletonBlock key={`attendance-kpi-skeleton-${index}`} className="h-24 rounded-xl border border-border" />)}</div>;
  if (isError || !stats) return <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 text-sm text-danger-text" data-testid="trainer_attendance-kpis-error"><p>{t('TEXT_UNABLE_TO_LOAD_ATTENDANCE_RECORDS')}</p><button type="button" onClick={onRetry} className="mt-2 min-h-11 rounded-lg px-3 font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">{t('TEXT_REFRESH')}</button></div>;
  const valuesByKey = { totalCheckIns: stats.totalCheckIns, memberCheckIns: stats.memberCheckIns, staffCheckIns: stats.staffCheckIns } as const;

  const defaultAccent = {
    border: 'border-border hover:border-warning border-l-4 border-l-warning',
    topBar: 'bg-warning',
  };
  const attendanceAccents: Record<string, { border: string; topBar: string }> = {
    totalCheckIns: defaultAccent,
    memberCheckIns: {
      border: 'border-border hover:border-info border-l-4 border-l-info',
      topBar: 'bg-info',
    },
    staffCheckIns: {
      border: 'border-border hover:border-success border-l-4 border-l-success',
      topBar: 'bg-success',
    },
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label={t("TEXT_TODAY_ATTENDANCE_KPIS")}>
      {TRAINER_ATTENDANCE_KPI_PRESENTATION.map((config) => {
        const accent = attendanceAccents[config.key] ?? defaultAccent;
        return (
          <div key={t(config.labelKey)} className={`relative overflow-hidden bg-card rounded-2xl p-4 shadow-card border ${accent.border} flex items-center gap-3 motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5`}>
            <span aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 ${accent.topBar}`} />
            <div className={`relative w-10 h-10 rounded-xl border border-border ${config.bg} flex items-center justify-center shrink-0`}>
              <config.icon size={18} strokeWidth={2} className={config.color} aria-hidden="true" />
            </div>
            <div className="relative min-w-0">
              <p className="text-xs text-text-secondary font-medium line-clamp-2">{getKpiTitle(config.key, config.labelKey)}</p>
              <p className="text-kpi font-extrabold text-text-primary tabular-nums">{valuesByKey[config.key]}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

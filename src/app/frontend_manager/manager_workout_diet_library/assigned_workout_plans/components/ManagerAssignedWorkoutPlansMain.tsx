// RESPONSIBILITY: Coordinates the assigned-workout-plans screen’s query status and delegates empty-state or assignment-list presentation; it does not assign workouts or own query transport.
'use client';

import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import CopyButton from '@/components/ui/CopyButton';
import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import { useWorkoutAssignmentsQuery } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/hooks/useManagerAssignedWorkoutPlansQueries';
import { getManagerAssignedWorkoutPlansErrorMessage } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/utils/ManagerAssignedWorkoutPlansErrorMessage';
import { ManagerWorkoutPlansDisplayValue, ManagerWorkoutPlansFormatDate } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/utils/ManagerWorkoutPlansFormatters';
import ManagerAssignedWorkoutPlansEmptyState from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/components/ManagerAssignedWorkoutPlansEmptyState';
import { ManagerAssignedWorkoutPlansSectionBoundary } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/components/ManagerAssignedWorkoutPlansSectionBoundary';

const ASSIGNED_LOADING_KEYS = ['awp-skel-1', 'awp-skel-2', 'awp-skel-3', 'awp-skel-4'] as const;

export default function AssignedWorkoutPlansMain() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const locale = useLocale();
  const { data = [], isPending, isError, error, isFetching, refetch } = useWorkoutAssignmentsQuery();

  if (isPending) {
    return (
      <section
        className="p-4 sm:p-6 space-y-5"
        role="status"
        aria-live="polite"
        aria-busy="true"
        data-testid="manager-assigned-workout-plans-loading"
      >
        <p className="sr-only">{t('COPY_LOADING_ASSIGNED_PLANS')}</p>
        <div className="h-9 w-64 rounded-xl bg-input motion-safe:animate-pulse" />
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-card">
          {ASSIGNED_LOADING_KEYS.map((rowKey) => (
            <div key={rowKey} className="h-10 rounded-lg bg-input motion-safe:animate-pulse" />
          ))}
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section
        className="m-4 sm:m-6 rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3 shadow-card"
        aria-labelledby="assigned-plans-error-title"
        data-testid="manager-assigned-workout-plans-error"
      >
        <p id="assigned-plans-error-title" className="text-sm text-danger-text" role="alert">
          {getManagerAssignedWorkoutPlansErrorMessage(error, t('TEXT_GENERIC_ERROR'))}
        </p>
        <button
          type="button"
          onClick={() => { void refetch(); }}
          disabled={isFetching}
          aria-busy={isFetching}
          data-testid="manager-assigned-workout-plans-retry"
          className="inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {isFetching ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />{t('COPY_LOADING_ASSIGNED_PLANS')}</> : t('COPY_TRY_AGAIN')}
        </button>
      </section>
    );
  }

  if (data.length === 0) {
    return (
      <section className="p-4 sm:p-6 space-y-5">
        <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_ASSIGNED_WORKOUT_PLANS')}</h1>
        <ManagerAssignedWorkoutPlansEmptyState />
      </section>
    );
  }

  const labels = [t('COPY_MEMBER_NAME'), t('COPY_ASSIGNED_PLAN'), t('COPY_ASSIGNED'), t('COPY_START_DATE')];

  return (
    <section className="p-4 sm:p-6 space-y-5">
      <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_ASSIGNED_WORKOUT_PLANS')}</h1>
      <ManagerAssignedWorkoutPlansSectionBoundary
        title={t('AWP_BOUNDARY_TITLE')}
        message={t('AWP_BOUNDARY_MESSAGE')}
        retryLabel={t('AWP_BOUNDARY_RETRY')}
      >
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <div role="region" tabIndex={0} aria-label={t('AWP_ARIA_TABLE')} className="max-h-160 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
            <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={labels}>
              <table className="w-full text-start">
                <thead className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                  <tr>
                    <th className="sticky start-0 z-10 bg-surface-highlight border-e border-border px-4 py-3.5 text-xs font-bold uppercase tracking-wider text-text-secondary whitespace-nowrap">{t('COPY_MEMBER_NAME')}</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-secondary whitespace-nowrap">{t('COPY_ASSIGNED_PLAN')}</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-secondary whitespace-nowrap">{t('COPY_ASSIGNED')}</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-secondary whitespace-nowrap">{t('COPY_START_DATE')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.map((row) => (
                    <tr key={row.id} data-testid={`manager-assigned-workout-plans-row-${row.id}`} className="hover:bg-surface-hover motion-safe:transition-colors group">
                      <td className="sticky start-0 z-10 bg-card border-e border-border px-4 py-3 text-sm font-medium text-text-primary group-hover:bg-surface-hover motion-safe:transition-colors whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span>{ManagerWorkoutPlansDisplayValue(row.memberName)}</span>
                          <CopyButton value={row.memberName} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{ManagerWorkoutPlansDisplayValue(row.planName)}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{ManagerWorkoutPlansDisplayValue(row.assignedBy)}</td>
                      <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{ManagerWorkoutPlansFormatDate(row.startDate, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ManagerInfrastructureResponsiveTable>
          </div>
        </div>
      </ManagerAssignedWorkoutPlansSectionBoundary>
    </section>
  );
}

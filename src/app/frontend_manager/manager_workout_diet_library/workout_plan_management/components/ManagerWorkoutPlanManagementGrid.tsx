// RESPONSIBILITY: Renders ManagerWorkoutPlanManagementGrid's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { useRef, useState } from 'react';

import { Dumbbell, Edit2, Loader2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';
import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructurePaginationDefaults';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import ManagerWorkoutPlanManagementEmptyState from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/components/ManagerWorkoutPlanManagementEmptyState';
import { useManagerWorkoutPlansLogic } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansLogic';
import { useDeleteWorkoutMutation } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansMutations';
import { useWorkoutPlansQuery } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/hooks/useManagerWorkoutPlansQueries';
import { ManagerWorkoutPlansDisplayValue, ManagerWorkoutPlansGetLevelLabelKey } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/utils/ManagerWorkoutPlansFormatters';

function getWorkoutLevelBadgeClass(level: string): string {
  if (level === 'BEGINNER') return 'bg-success text-on-success';
  if (level === 'INTERMEDIATE') return 'bg-warning text-on-warning';
  return 'bg-danger text-on-danger';
}

/** @description Renders the workout plan grid with loading, error, retry, empty, pagination, edit, and guarded delete flows. */
export default function ManagerWorkoutPlanManagementGrid() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const tOwn = useTranslations('manager_workout_plan_management');

  const { search, levelFilter, currentPage, setCurrentPage, openEditWk } = useManagerWorkoutPlansLogic();
  const { confirm } = useConfirm();
  const deleteKeyByIdRef = useRef(new Map<string, string>());
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data, isPending, isFetching, isError, error, refetch } = useWorkoutPlansQuery({
    search,
    level: levelFilter !== 'ALL' ? levelFilter : '',
    page: currentPage.toString(),
  });

  const { deleteWorkout, isPending: isDeleting } = useDeleteWorkoutMutation();

  const workouts = data?.workouts || [];
  const totalWorkouts = data?.total || 0;
  const totalPages = Math.ceil(totalWorkouts / MANAGER_ITEMS_PER_PAGE) || 1;

  if (isPending) {
    return <ManagerTableSkeleton rows={6} />;
  }

  if (isError) {
    return (
      <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-danger-text">
          {ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR'))}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="min-h-11 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover cursor-pointer motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_TRY_AGAIN')}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-96 space-y-3">
      {isFetching && (
        <div role="status" aria-live="polite" className="flex items-center justify-end gap-2 text-xs text-text-secondary">
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          <span>{tOwn('COPY_REFRESHING')}</span>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 flex-1 content-start">
        {workouts.map((w, mapIndex) => {
          const isRowDeleting = deletingId === w.id && isDeleting;
          return (
            <div
              key={w.id}
              className="border border-border rounded-2xl p-5 hover:border-primary hover:shadow-card motion-safe:transition-transform bg-card motion-safe:hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  data-testid={`manager_workout-workout-managerworkoutplansgrid-status-primary-${mapIndex}`}
                  className="w-10 h-10 bg-info-bg rounded-xl flex items-center justify-center"
                >
                  <Dumbbell size={18} strokeWidth={2} aria-hidden="true" className="text-info-text" />
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${getWorkoutLevelBadgeClass(w.level)}`}
                    data-testid="manager_workout-managerworkoutplansgrid-status-badge-1"
                  >
                    {t(ManagerWorkoutPlansGetLevelLabelKey(w.level))}
                  </span>
                  <button
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 text-info-text hover:bg-info-bg rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                    data-testid={`manager_workout-workout-managerworkoutplansgrid-button-edit-workout-plan-${w.id}`}
                    aria-label={t('TEXT_EDIT_WORKOUT_PLAN', { value: w.name })}
                    disabled={isDeleting}
                    onClick={() => openEditWk(w)}
                    type="button"
                  >
                    <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button
                    className="min-h-11 min-w-11 inline-flex items-center justify-center p-1.5 text-danger-text hover:bg-danger-bg rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                    data-testid={`manager_workout-workout-managerworkoutplansgrid-button-delete-workout-plan-${w.id}`}
                    aria-label={t('TEXT_DELETE_WORKOUT_PLAN', { value: w.name })}
                    aria-busy={isRowDeleting}
                    disabled={isDeleting}
                    onClick={async () => {
                      if (isDeleting) return;
                      const ok = await confirm({
                        title: t('COPY_DELETE_WORKOUT_PLAN'),
                        message: t('TEXT_DELETE_WORKOUT_CONFIRM_MESSAGE', { value: w.name }),
                        type: 'danger',
                        confirmText: t('COPY_DELETE_3'),
                      });
                      if (!ok) return;
                      setDeletingId(w.id);
                      try {
                        const key = deleteKeyByIdRef.current.get(w.id) ?? ManagerInfrastructureIdempotency();
                        deleteKeyByIdRef.current.set(w.id, key);
                        const response = await deleteWorkout({ id: w.id, idempotencyKey: key });
                        deleteKeyByIdRef.current.delete(w.id);
                        ManagerInfrastructureShowSuccessToast(response.message, 'manager-workout-plan-success');
                      } catch (e: unknown) {
                        ManagerInfrastructureShowErrorToast(e, 'manager-workout-plan-error');
                      } finally {
                        setDeletingId(null);
                      }
                    }}
                    type="button"
                  >
                    {isRowDeleting ? (
                      <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <h3 className="font-semibold text-text-primary mb-3">{ManagerWorkoutPlansDisplayValue(w.name)}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
                {[
                  { l: t('COPY_DAYS'), v: w.days },
                  { l: t('COPY_EXERCISES_1'), v: w.exercises },
                  { l: t('COPY_DURATION'), v: w.duration },
                ].map((s) => (
                  <div key={s.l} className="bg-input rounded-lg p-2 text-center border border-border">
                    <p className="text-sm font-bold text-text-primary">
                      {Array.isArray(s.v) ? s.v.length : ManagerWorkoutPlansDisplayValue(s.v)}
                    </p>
                    <p className="text-xs text-text-secondary">{s.l}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1 mb-3">
                {w.tags?.map((tag: string, tagIndex: number) => (
                  <span key={`${w.id}-tag-${tagIndex}`} className="text-xs bg-input text-text-secondary px-2 py-0.5 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>

              <p className="text-xs text-text-secondary">
                {t('COPY_FOCUS_2')}{' '}
                <span className="font-medium text-text-primary">{ManagerWorkoutPlansDisplayValue(w.focus)}</span>
              </p>
            </div>
          );
        })}
        {workouts.length === 0 && <ManagerWorkoutPlanManagementEmptyState />}
      </div>
      {totalWorkouts > 0 && (
        <div className="mt-6">
          <ManagerPagination
            data-testid="manager_workout-managerworkoutplansgrid-managerpagination-1"
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalWorkouts}
            itemsPerPage={MANAGER_ITEMS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
}

export const ManagerWorkoutPlansGrid = ManagerWorkoutPlanManagementGrid;

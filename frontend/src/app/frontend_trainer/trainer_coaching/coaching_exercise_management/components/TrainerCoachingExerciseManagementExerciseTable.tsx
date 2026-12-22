"use client";
// RESPONSIBILITY: Renders the browseable exercise library as a semantic desktop table and mobile card stack, with server-side controls and safe mutations.
// DATA FLOW: URL search/filter/sort/page -> TanStack Query -> exercises -> UI action -> mutation -> query invalidation.
import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Edit2, Eye, Loader2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerCoachingExerciseManagementQuickViewModal from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementQuickViewModal';
import TrainerWorkoutExerciseEmptyState from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementExerciseEmptyState';
import TrainerInfrastructurePagination from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructurePagination';
import TrainerInfrastructureTableSkeleton from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructureTableSkeleton';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructureTooltip';
import {
  TRAINER_WORKOUT_DIFFICULTY_STYLES,
  TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/TrainerCoachingExerciseManagementConstants';
import { useTrainerWorkoutFilters } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementFilters';
import { useTrainerWorkoutMutations } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementMutations';
import { useTrainerWorkoutExercisesQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementQuery';
import { useTrainerInfrastructureConfirm } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureConfirm';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureIdempotencyKey';
import { useTrainerWorkoutStore } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/state/useTrainerCoachingExerciseManagementStore';
import { TRAINER_WORKOUT_SORT_FIELDS } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementSortConstants';
import { TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementTrainerInfrastructureConstants';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementTrainerInfrastructureUserSafeError';
import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';
import type {
  TrainerWorkoutSortDirection,
  TrainerWorkoutSortField,
} from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementSortTypes';
import type { TrainerWorkoutExercise } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementTypes';

const sortLabel = (field: TrainerWorkoutSortField, active: TrainerWorkoutSortField, direction: TrainerWorkoutSortDirection) =>
  field !== active ? 'TEXT_ASCENDING' : direction === 'asc' ? 'TEXT_DESCENDING' : 'TEXT_ASCENDING';

export default function TrainerWorkoutExerciseTable() {
  const t = useTranslations('TRAINER_WORKOUT');
  const { search, category, page, setPage, sortBy, sortDirection, setSort } = useTrainerWorkoutFilters();
  const { data, isPending, isError, isFetching, error, refetch } = useTrainerWorkoutExercisesQuery(search, category, page, sortBy, sortDirection);
  const { setEditExerciseId, setShowExModal } = useTrainerWorkoutStore();
  const [quickViewExercise, setQuickViewExercise] = useState<TrainerWorkoutExercise | null>(null);
  const { deleteExercise } = useTrainerWorkoutMutations();
  const { confirm } = useTrainerInfrastructureConfirm();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const idempotencyKeys = useTrainerInfrastructureIdempotencyKey();
  const exercises = data?.exercises ?? [];
  const totalExercises = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalExercises / TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE));

  const openExerciseEditor = (id: string) => {
    setEditExerciseId(id);
    setShowExModal(true);
  };

  const handleDelete = async (id: string) => {
    const confirmed = await confirm({
      title: t('TEXT_DELETE_EXERCISE_TITLE'),
      message: t('TEXT_DELETE_EXERCISE_MESSAGE'),
      type: 'danger',
      confirmText: t('TEXT_DELETE'),
      requireTypedConfirmation: true,
      confirmationPhrase: t('TEXT_DELETE_EXERCISE_CONFIRMATION'),
    });
    if (!confirmed) return;
    const actionId = `delete-exercise-${id}`;
    const key = idempotencyKeys.begin(actionId);
    try {
      const response = await deleteExercise({ id, idempotencyKey: key });
      idempotencyKeys.clear(actionId);
      showSuccess(response.message, actionId);
    } catch (deleteError) {
      showError(deleteError, actionId);
    }
  };

  if (isPending) return <TrainerInfrastructureTableSkeleton rows={6} columns={TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS.length} />;
  if (isError) {
    return (
      <div role="alert" className="text-center py-16 bg-card rounded-2xl border border-border" data-testid="trainer_workout-workout-exercise_table_unable_to_load_exercises_right_now">
        <p className="text-danger-text font-medium" data-testid="trainer_workout-exercise-table_error_state">{t('TEXT_UNABLE_TO_LOAD_EXERCISES_RIGHT_NOW')}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-3 min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          data-testid="trainer_workout-trainerworkoutexercisetable-button_1"
        >
          {isFetching ? <><Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />{t('TEXT_RETRYING')}</> : t('TEXT_RETRY')}
        </button>
        <p className="text-xs mt-2 text-text-secondary">{TrainerInfrastructureUserSafeError(error, t('TEXT_UNABLE_TO_LOAD_EXERCISES_RIGHT_NOW'))}</p>
      </div>
    );
  }

  const TABLE_COLUMN_COUNT = TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS.length;
  const headers: Array<{ label: string; field?: TrainerWorkoutSortField }> = [
    { label: t(TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS[0]!.labelKey), field: TRAINER_WORKOUT_SORT_FIELDS.NAME },
    { label: t(TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS[1]!.labelKey), field: TRAINER_WORKOUT_SORT_FIELDS.CATEGORY },
    { label: t(TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS[2]!.labelKey) },
    { label: t(TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS[3]!.labelKey), field: TRAINER_WORKOUT_SORT_FIELDS.DIFFICULTY },
    { label: t(TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS[4]!.labelKey) },
  ];

  return (
    <div className="flex flex-col h-full min-h-96 gap-4">
      <div className="hidden md:block flex-1">
        <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
          <div className="max-h-screen overflow-auto">
            <table className="w-full min-w-table text-start border-collapse">
              <thead className="sticky top-0 z-10 bg-input border-b border-border shadow-card">
                <tr className="bg-input" data-testid="trainer_workout-TrainerWorkoutExerciseTable-row-1">
                  {headers.map((header, idx) => {
                    const isActions = idx === headers.length - 1;
                    return (
                      <th key={header.label} scope="col" aria-sort={header.field ? (sortBy === header.field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none') : undefined} className={`${isActions ? 'text-end' : 'text-start'} text-xs font-semibold text-text-secondary uppercase tracking-wider px-4 py-3 whitespace-nowrap`}>
                        {header.field ? (
                          <button type="button" onClick={() => setSort(header.field!)} aria-label={`${header.label}: ${t(sortLabel(header.field, sortBy, sortDirection))}`} className="min-h-11 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg px-1 -ms-1 motion-safe:transition-all cursor-pointer" data-testid={`trainer_workout-exercise-table-sort-${header.field}`}>
                            {header.label}
                            {sortBy === header.field ? (sortDirection === 'asc' ? <ArrowUp size={18} strokeWidth={2} aria-hidden="true" className="text-primary-text" /> : <ArrowDown size={18} strokeWidth={2} aria-hidden="true" className="text-primary-text" />) : <ArrowUpDown size={18} strokeWidth={2} aria-hidden="true" className="text-text-secondary" />}
                          </button>
                        ) : (
                          <span className={`min-h-11 inline-flex items-center ${isActions ? 'justify-end w-full' : ''}`}>{header.label}</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {exercises.map((exercise) => (
                  <tr key={exercise.id} className="hover:bg-surface-hover motion-safe:transition-colors group focus-within:bg-surface-hover" data-testid={`trainer_workout-exercise-table_row${exercise.id}`}>
                    <td className="px-4 py-3.5 text-sm font-medium text-text-primary group-hover:bg-surface-hover motion-safe:transition-colors">
                      <div className="flex items-center gap-2 min-w-0">
                        <TrainerInfrastructureTooltip content={String(displayValue(exercise.name))}>
                          <span className="truncate max-w-60 inline-block font-bold text-text-primary text-sm">{displayValue(exercise.name)}</span>
                        </TrainerInfrastructureTooltip>
                        <CopyButton value={String(exercise.name ?? '')} label={t('TEXT_COPY_EXERCISE_NAME')} />
                      </div>
                      <p className="text-xs text-text-secondary font-mono flex items-center gap-1.5 mt-0.5">#{exercise.id.slice(-6)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-text-secondary max-w-52 truncate">{Array.isArray(exercise.muscleGroup) ? displayValue(exercise.muscleGroup.join(', ')) : displayValue(exercise.muscleGroup)}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><span className="text-xs bg-input text-text-secondary border border-border px-2.5 py-1 rounded-full font-medium">{displayValue(exercise.equipment)}</span></td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[exercise.difficulty as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-text-secondary'}`}>{displayValue(exercise.difficulty)}</span></td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" aria-label={t('TEXT_VIEW_EXERCISE_DETAILS_ARIA', { name: exercise.name })} title={t('TEXT_VIEW_EXERCISE')} onClick={(event) => { event.stopPropagation(); setQuickViewExercise(exercise); }} className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-info-text bg-info-bg hover:bg-surface-hover border border-border rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_workout-exercise-table-view-${exercise.id}`}><Eye size={18} strokeWidth={2} aria-hidden="true" /></button>
                        <button type="button" aria-label={t('TEXT_EDIT_EXERCISE_ARIA', { name: exercise.name })} title={t('TEXT_EDIT_EXERCISE_ARIA', { name: exercise.name })} onClick={(event) => { event.stopPropagation(); openExerciseEditor(exercise.id); }} className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-warning-text bg-warning-bg hover:bg-surface-hover border border-border rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_workout-exercise-table-edit-${exercise.id}`}><Edit2 size={18} strokeWidth={2} aria-hidden="true" /></button>
                        <button type="button" aria-label={t('TEXT_DELETE_EXERCISE_ARIA', { name: exercise.name })} title={t('TEXT_DELETE_EXERCISE_ARIA', { name: exercise.name })} onClick={(event) => { event.stopPropagation(); void handleDelete(exercise.id); }} className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-danger-text bg-danger-bg hover:bg-surface-hover border border-border rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_workout-exercise-table-delete-${exercise.id}`}><Trash2 size={18} strokeWidth={2} aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {exercises.length === 0 && (
                  <tr data-testid="trainer_workout-TrainerWorkoutExerciseTable-row-2"><td colSpan={TABLE_COLUMN_COUNT}><TrainerWorkoutExerciseEmptyState search={search} /></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="md:hidden space-y-3 p-3">
        {exercises.length === 0 ? <TrainerWorkoutExerciseEmptyState search={search} /> : exercises.map((exercise) => (
          <article key={exercise.id} className="bg-card rounded-xl border border-border p-4 shadow-card" data-testid={`trainer_workout-exercise-table_card${exercise.id}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><TrainerInfrastructureTooltip content={String(displayValue(exercise.name))}><h3 className="font-semibold text-text-primary truncate">{displayValue(exercise.name)}</h3></TrainerInfrastructureTooltip><p className="text-xs text-text-secondary">{t('TEXT_EXERCISE')}</p></div>
              <span className={`shrink-0 inline-flex px-2 py-1 rounded-full text-xs font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[exercise.difficulty as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-text-secondary'}`}>{displayValue(exercise.difficulty)}</span>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_PRIMARY_MUSCLE')}</span><span className="text-text-primary">{Array.isArray(exercise.muscleGroup) ? displayValue(exercise.muscleGroup.join(', ')) : displayValue(exercise.muscleGroup)}</span></p>
              <p><span className="block text-xs font-semibold text-text-secondary uppercase">{t('TEXT_EQUIPMENT')}</span><span className="text-text-primary">{displayValue(exercise.equipment)}</span></p>
            </div>
            <div className="mt-4 pt-3 border-t border-border flex flex-wrap gap-2">
              <button type="button" onClick={() => setQuickViewExercise(exercise)} className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-info-bg text-info-text font-semibold px-3 text-xs cursor-pointer" aria-label={t('TEXT_VIEW_EXERCISE_DETAILS_ARIA', { name: exercise.name })}><Eye size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_VIEW_EXERCISE')}</button>
              <button type="button" onClick={() => openExerciseEditor(exercise.id)} className="min-h-11 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-warning-bg text-warning-text text-xs font-semibold hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('TEXT_EDIT_EXERCISE_ARIA', { name: exercise.name })} data-testid={`trainer_workout-exercise-table-mobile-edit-${exercise.id}`}><Edit2 size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_EDIT_EXERCISE')}</button>
              <button type="button" onClick={() => void handleDelete(exercise.id)} className="min-h-11 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-danger-bg text-danger-text text-xs font-semibold px-3 hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('TEXT_DELETE_EXERCISE_ARIA', { name: exercise.name })} data-testid={`trainer_workout-exercise-table-mobile-delete-${exercise.id}`}><Trash2 size={18} strokeWidth={2} aria-hidden="true" />{t('TEXT_DELETE')}</button>
            </div>
          </article>
        ))}
      </div>
      <TrainerInfrastructurePagination currentPage={page} totalPages={totalPages} totalItems={totalExercises} itemsPerPage={TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE} onPageChange={setPage} />
      <TrainerCoachingExerciseManagementQuickViewModal exercise={quickViewExercise} onClose={() => setQuickViewExercise(null)} onEdit={openExerciseEditor} />
    </div>
  );
}

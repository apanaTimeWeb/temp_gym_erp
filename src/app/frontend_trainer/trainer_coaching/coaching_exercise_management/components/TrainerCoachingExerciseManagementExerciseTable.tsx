"use client";
// RESPONSIBILITY: Renders the browseable exercise library as a semantic desktop table and mobile card stack, with server-side controls and safe mutations.
/**
 * @description Renders workout exercises with semantic table structure, feature actions, and the documented mobile interaction pattern.
 * @dependencies Uses workout-owned exercise data, formatting helpers, mutation state, and approved infrastructure UI primitives.
 * @edge-cases Handles nullable values, long exercise names, repeated edits/deletes, keyboard access, and mobile action reachability.
 */
// DATA FLOW: URL search/filter/sort/page → TanStack Query → exercises → UI action → mutation → query invalidation.
import { useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Edit2, Eye, Loader2, Trash2 } from 'lucide-react';
import TrainerCoachingExerciseManagementQuickViewModal from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementQuickViewModal';
import type { TrainerWorkoutExercise } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementTypes';

import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementTrainerInfrastructureConstants';

import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementTrainerInfrastructureUserSafeError';

import { useTrainerInfrastructureConfirm } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureConfirm';

import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureFeedback';

import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/TrainerCoachingExerciseManagementuseTrainerInfrastructureIdempotencyKey';

import TrainerWorkoutExerciseEmptyState from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementExerciseEmptyState';

import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructureTooltip';

import TrainerInfrastructurePagination from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructurePagination';

import TrainerInfrastructureTableSkeleton from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/components/TrainerCoachingExerciseManagementTrainerInfrastructureTableSkeleton';

import { TRAINER_WORKOUT_EXERCISE_TABLE_HEADERS, TRAINER_WORKOUT_DIFFICULTY_STYLES } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/config/TrainerCoachingExerciseManagementConstants';

import { useTrainerWorkoutFilters } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementFilters';

import { useTrainerWorkoutMutations } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementMutations';

import { useTrainerWorkoutExercisesQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/hooks/useTrainerCoachingExerciseManagementQuery';

import { useTrainerWorkoutStore } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/state/useTrainerCoachingExerciseManagementStore';

import { displayValue } from '@/lib/display_value';

import { TRAINER_WORKOUT_SORT_FIELDS } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/utils/TrainerCoachingExerciseManagementSortConstants';

import type { TrainerWorkoutSortDirection, TrainerWorkoutSortField } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementSortTypes';

const sortLabel = (field: TrainerWorkoutSortField, active: TrainerWorkoutSortField, direction: TrainerWorkoutSortDirection) => field !== active ? 'TEXT_ASCENDING' : direction === 'asc' ? 'TEXT_DESCENDING' : 'TEXT_ASCENDING';

/**
 * @description Renders the exercise browse surface with server-side controls, accessible actions and mobile card-stack conversion.
 * @dependencies URL-owned workout filters, TanStack Query, feature mutation hooks, confirmation/feedback infrastructure and feature constants.
 * @edge-case Keeps the complete exercise record visible on mobile and guards destructive deletion with type-to-confirm.
 */
/**
 * @description Renders the Trainer exercise library table and owns row-level edit/delete interactions through the workout mutation contract.
 * @dependencies TrainerWorkoutWorkout query/mutation hooks and module-owned constants/types.
 * @edge-case Destructive deletion remains confirmation-protected and pagination remains coherent after mutation.
 */
/**
 * @description Renders the workout data table with module-owned status formatting, row actions, responsive behavior, and keyboard-accessible interactions.
 * @dependencies Uses only documented workout module dependencies and approved global infrastructure/UI primitives.
 * @edge-case Preserves nullable-value fallbacks, keyboard access to row actions, and the documented mobile table strategy.
 */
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
    const confirmed = await confirm({ title: t('TEXT_DELETE_EXERCISE_TITLE'), message: t('TEXT_DELETE_EXERCISE_MESSAGE'), type: 'danger', confirmText: t('TEXT_DELETE'), requireTypedConfirmation: true, confirmationPhrase: t('TEXT_DELETE_EXERCISE_CONFIRMATION') });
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
  if (isError) return <div role="alert" className="text-center py-16 bg-card rounded-2xl border border-border" data-testid="trainer_workout-workout-exercise_table_unable_to_load_exercises_right_now"><p className="text-danger font-medium" data-testid="trainer_workout-exercise-table_error_state">{t('TEXT_UNABLE_TO_LOAD_EXERCISES_RIGHT_NOW')}</p><button type="button" onClick={() => void refetch()} disabled={isFetching} className="mt-3 min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95" data-testid="trainer_workout-trainerworkoutexercisetable-button_1">{isFetching ? <><Loader2 size={18} className="motion-safe:animate-spin" aria-hidden="true" strokeWidth={2} />{t('TEXT_RETRYING')}</> : t('TEXT_RETRY')}</button><p className="text-xs mt-2 text-secondary">{TrainerInfrastructureUserSafeError(error, t('TEXT_UNABLE_TO_LOAD_EXERCISES_RIGHT_NOW'))}</p></div>;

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
          <div className="max-h-[640px] overflow-auto">
            <table className="w-full min-w-[780px] text-start border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-[#152038] border-b border-border dark:border-white/10 shadow-[0_2px_10px_rgba(0,0,0,0.18)]">
                <tr className="bg-slate-100 dark:bg-[#152038]" data-testid="trainer_workout-TrainerWorkoutExerciseTable-row-1">
                  {headers.map((header, idx) => {
                    const isActions = idx === headers.length - 1;
                    return (
                      <th
                        key={header.label}
                        scope="col"
                        aria-sort={header.field ? (sortBy === header.field ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                        className={`${isActions ? 'text-end' : 'text-start'} text-xs font-semibold text-secondary uppercase tracking-wider px-4 py-3 whitespace-nowrap`}
                      >
                        {header.field ? (
                          <button
                            type="button"
                            onClick={() => setSort(header.field!)}
                            aria-label={`${header.label}: ${t(sortLabel(header.field, sortBy, sortDirection))}`}
                            className="min-h-9 inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg px-1 -ms-1 motion-safe:transition-all motion-safe:duration-base motion-safe:ease-in-out motion-safe:active:scale-95 cursor-pointer"
                            data-testid={`trainer_workout-exercise-table-sort-${header.field}`}
                          >
                            {header.label}
                            {sortBy === header.field ? (
                              sortDirection === 'asc' ? <ArrowUp size={15} aria-hidden="true" className="text-orange-500" strokeWidth={2.2} /> : <ArrowDown size={15} aria-hidden="true" className="text-orange-500" strokeWidth={2.2} />
                            ) : (
                              <ArrowUpDown size={15} aria-hidden="true" className="text-secondary/60" strokeWidth={2} />
                            )}
                          </button>
                        ) : (
                          <span className={`min-h-9 inline-flex items-center ${isActions ? 'justify-end w-full' : ''}`}>{header.label}</span>
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {exercises.map((exercise) => (
                  <tr
                    key={exercise.id}
                    className="hover:bg-surface-hover transition-colors group focus-within:bg-surface-hover"
                    data-testid={`trainer_workout-exercise-table_row${exercise.id}`}
                  >
                    <td className="px-4 py-3.5 text-sm font-medium text-text-primary group-hover:bg-surface-hover transition-colors">
                      <div className="flex items-center gap-2 min-w-0">
                        <TrainerInfrastructureTooltip content={String(displayValue(exercise.name))}>
                          <span className="truncate max-w-[240px] inline-block font-bold text-text-primary text-sm">{displayValue(exercise.name)}</span>
                        </TrainerInfrastructureTooltip>
                        <CopyButton value={String(exercise.name ?? '')} />
                      </div>
                      <p className="text-xs text-secondary font-mono flex items-center gap-1.5 mt-0.5">#{exercise.id.slice(-6)}</p>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-secondary max-w-[200px] truncate">{Array.isArray(exercise.muscleGroup) ? displayValue(exercise.muscleGroup.join(', ')) : displayValue(exercise.muscleGroup)}</td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><span className="text-xs bg-input text-secondary border border-border px-2.5 py-1 rounded-full font-medium">{displayValue(exercise.equipment)}</span></td>
                    <td className="px-4 py-3.5 whitespace-nowrap"><span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[exercise.difficulty as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-secondary'}`}>{displayValue(exercise.difficulty)}</span></td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" aria-label={`View details for ${exercise.name}`} title="View details" onClick={(event) => { event.stopPropagation(); setQuickViewExercise(exercise); }} className="min-w-9 min-h-9 inline-flex items-center justify-center p-1.5 text-sky-600 dark:text-sky-300 bg-sky-500/15 hover:bg-sky-500 hover:text-white border border-sky-500/35 rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_workout-exercise-table-view-${exercise.id}`}><Eye size={16} strokeWidth={2.2} aria-hidden="true" /></button>
                        <button type="button" aria-label={t('TEXT_EDIT_EXERCISE_ARIA', { name: exercise.name })} title={t('TEXT_EDIT_EXERCISE_ARIA', { name: exercise.name })} onClick={(event) => { event.stopPropagation(); openExerciseEditor(exercise.id); }} className="min-w-9 min-h-9 inline-flex items-center justify-center p-1.5 text-amber-500 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_workout-exercise-table-edit-${exercise.id}`}><Edit2 size={16} strokeWidth={2} aria-hidden="true" /></button>
                        <button type="button" aria-label={t('TEXT_DELETE_EXERCISE_ARIA', { name: exercise.name })} title={t('TEXT_DELETE_EXERCISE_ARIA', { name: exercise.name })} onClick={(event) => { event.stopPropagation(); void handleDelete(exercise.id); }} className="min-w-9 min-h-9 inline-flex items-center justify-center p-1.5 text-rose-500 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 rounded-xl motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" data-testid={`trainer_workout-exercise-table-delete-${exercise.id}`}><Trash2 size={16} strokeWidth={2} aria-hidden="true" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {exercises.length === 0 && (
                  <tr data-testid="trainer_workout-TrainerWorkoutExerciseTable-row-2">
                    <td colSpan={TABLE_COLUMN_COUNT}><TrainerWorkoutExerciseEmptyState search={search} /></td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="md:hidden space-y-3 p-3">{exercises.length === 0 ? <TrainerWorkoutExerciseEmptyState search={search} /> : exercises.map((exercise) => <article key={exercise.id} className="bg-card rounded-xl border border-border p-4 shadow-card" data-testid={`trainer_workout-exercise-table_card${exercise.id}`}><div className="flex items-start justify-between gap-3"><div className="min-w-0"><TrainerInfrastructureTooltip content={String(displayValue(exercise.name))}><h3 className="font-semibold text-text-primary truncate">{displayValue(exercise.name)}</h3></TrainerInfrastructureTooltip><p className="text-xs text-secondary">{t('TEXT_EXERCISE')}</p></div><span className={`shrink-0 inline-flex px-2 py-1 rounded-full text-xs font-semibold ${TRAINER_WORKOUT_DIFFICULTY_STYLES[exercise.difficulty as keyof typeof TRAINER_WORKOUT_DIFFICULTY_STYLES] ?? 'bg-input text-secondary'}`}>{displayValue(exercise.difficulty)}</span></div><div className="mt-4 space-y-3 text-sm"><p><span className="block text-xs font-semibold text-secondary uppercase">{t('TEXT_PRIMARY_MUSCLE')}</span><span className="text-text-primary">{Array.isArray(exercise.muscleGroup) ? displayValue(exercise.muscleGroup.join(', ')) : displayValue(exercise.muscleGroup)}</span></p><p><span className="block text-xs font-semibold text-secondary uppercase">{t('TEXT_EQUIPMENT')}</span><span className="text-text-primary">{displayValue(exercise.equipment)}</span></p></div><div className="mt-4 pt-3 border-t border-border flex flex-wrap gap-2"><button type="button" onClick={() => setQuickViewExercise(exercise)} className="min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/15 text-sky-600 dark:text-sky-300 font-semibold px-3 text-xs cursor-pointer" aria-label={`View details for ${exercise.name}`}><Eye size={15} />View</button><button type="button" onClick={() => { setEditExerciseId(exercise.id); setShowExModal(true); }} className="min-h-10 flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-300 text-xs font-semibold hover:bg-amber-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('TEXT_EDIT_EXERCISE_ARIA', { name: exercise.name })} data-testid={`trainer_workout-exercise-table-mobile-edit-${exercise.id}`}><Edit2 size={15} strokeWidth={2} aria-hidden="true" />{t('TEXT_EDIT_EXERCISE')}</button><button type="button" onClick={() => void handleDelete(exercise.id)} className="min-h-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-500 text-xs font-semibold px-3 hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer" aria-label={t('TEXT_DELETE_EXERCISE_ARIA', { name: exercise.name })} data-testid={`trainer_workout-exercise-table-mobile-delete-${exercise.id}`}><Trash2 size={15} strokeWidth={2} aria-hidden="true" />{t('TEXT_DELETE')}</button></div></article>)}</div>
      <TrainerInfrastructurePagination currentPage={page} totalPages={totalPages} totalItems={totalExercises} itemsPerPage={TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE} onPageChange={setPage} />
      <TrainerCoachingExerciseManagementQuickViewModal
        exercise={quickViewExercise}
        onClose={() => setQuickViewExercise(null)}
        onEdit={openExerciseEditor}
      />
    </div>
  );
}


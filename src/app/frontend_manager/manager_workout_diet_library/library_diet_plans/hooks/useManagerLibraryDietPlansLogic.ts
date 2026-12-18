// DATA FLOW: URL/local UI state or feature input → feature hook → module-owned TanStack Query/Zustand mutation/query → observable UI result.
'use client';
import { useCallback, useMemo, useRef } from 'react';

import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { MANAGER_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/constants/ManagerLibraryDietPlansLocalPaginationDefaults';
import { useManagerInfrastructureDebounce } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansLocalDebounce';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/utils/ManagerLibraryDietPlansLocalGetErrorMessage';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/utils/ManagerLibraryDietPlansLocalIdempotency';

import { useManagerLibraryDietPlansUrlState } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansUrlState';
import { useManagerLibraryDietPlansMutations } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansMutations';
import { useManagerLibraryDietPlansQuery, useManagerLibraryDietPlansExercisesQuery } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/hooks/useManagerLibraryDietPlansQueries';
import { useManagerLibraryDietPlansUiStore } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/state/useManagerLibraryDietPlansUiStore';
import type { DietPlan, Exercise, ManagerLibraryDietPlansViewModel } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/manager_library_diet_plans.types';


/**
 * @description Coordinates diet plan & exercise library URL state, TanStack Query fetches, and idempotent CRUD/deletion-request mutations.
 * @dependencies Uses useManagerLibraryDietPlansUrlState, useManagerLibraryDietPlansMutations, useManagerLibraryDietPlansQueries, useManagerLibraryDietPlansUiStore, and ManagerConfirmProvider.
 * @edge-case Fingerprints Idempotency-Keys across identical retries, surfaces errors via toast/form state, and syncs search/view/page in the URL.
 */
export function useManagerLibraryDietPlansLogic(): ManagerLibraryDietPlansViewModel {
  const t = useTranslations('MANAGER_LIBRARY_DIET_PLANS');
  const { confirm } = useConfirm();
  const ui = useManagerLibraryDietPlansUiStore();
  const { view, search, currentPage, setView, setSearch, clearFilters, setCurrentPage } = useManagerLibraryDietPlansUrlState();

  const debouncedSearch = useManagerInfrastructureDebounce(search, 300);
  const params = useMemo(() => ({ search: debouncedSearch, page: String(currentPage), limit: String(MANAGER_ITEMS_PER_PAGE) }), [currentPage, debouncedSearch]);
  const dietQuery = useManagerLibraryDietPlansQuery(params);
  const exerciseQuery = useManagerLibraryDietPlansExercisesQuery(params);
  const mutations = useManagerLibraryDietPlansMutations();
  const deletionIdempotencyKeys = useRef(new Map<string, string>());
  const saveDietKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  const saveExerciseKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const clearDietIntentKey = useCallback(() => { saveDietKeyRef.current = null; }, []);
  const clearExerciseIntentKey = useCallback(() => { saveExerciseKeyRef.current = null; }, []);

  const saveDietPlan = useCallback(async (data: Partial<DietPlan>) => {
    const fingerprint = JSON.stringify({ id: ui.editDietId ?? 'create', ...data });
    const idempotencyKey = saveDietKeyRef.current?.fingerprint === fingerprint ? saveDietKeyRef.current.key : ManagerInfrastructureIdempotency();
    saveDietKeyRef.current = { fingerprint, key: idempotencyKey };
    const response = await mutations.saveDiet.mutateAsync({ id: ui.editDietId, data, idempotencyKey });
    saveDietKeyRef.current = null;
    ui.setShowDietModal(false);
    ui.showToast(response.message, 'success');
  }, [mutations.saveDiet, ui]);
  const deleteDietPlan = useCallback(async (id: string) => {
    const ok = await confirm({ title: t('DELETE_DIET_TITLE'), message: t('DELETE_DIET_MESSAGE'), confirmText: t('DELETE'), type: 'danger' });
    if (!ok) return;
    const keyId = `diet:${id}`;
    const idempotencyKey = deletionIdempotencyKeys.current.get(keyId) ?? ManagerInfrastructureIdempotency();
    deletionIdempotencyKeys.current.set(keyId, idempotencyKey);
    try {
      const response = await mutations.removeDiet.mutateAsync({ id, idempotencyKey });
      deletionIdempotencyKeys.current.delete(keyId);
      ui.showToast(response.message, 'success');
    } catch (error) { ui.showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); }
  }, [confirm, mutations.removeDiet, t, ui]);
  const saveExercise = useCallback(async (data: Partial<Exercise>) => {
    const fingerprint = JSON.stringify({ id: ui.editExerciseId ?? 'create', ...data });
    const idempotencyKey = saveExerciseKeyRef.current?.fingerprint === fingerprint ? saveExerciseKeyRef.current.key : ManagerInfrastructureIdempotency();
    saveExerciseKeyRef.current = { fingerprint, key: idempotencyKey };
    const response = await mutations.saveExercise.mutateAsync({ id: ui.editExerciseId, data, idempotencyKey });
    saveExerciseKeyRef.current = null;
    ui.setShowExerciseModal(false);
    ui.showToast(response.message, 'success');
  }, [mutations.saveExercise, ui]);
  const deleteExercise = useCallback(async (id: string) => {
    const ok = await confirm({ title: t('DELETE_EXERCISE_TITLE'), message: t('DELETE_EXERCISE_MESSAGE'), confirmText: t('DELETE'), type: 'danger' });
    if (!ok) return;
    const keyId = `exercise:${id}`;
    const idempotencyKey = deletionIdempotencyKeys.current.get(keyId) ?? ManagerInfrastructureIdempotency();
    deletionIdempotencyKeys.current.set(keyId, idempotencyKey);
    try {
      const response = await mutations.removeExercise.mutateAsync({ id, idempotencyKey });
      deletionIdempotencyKeys.current.delete(keyId);
      ui.showToast(response.message, 'success');
    } catch (error) { ui.showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); }
  }, [confirm, mutations.removeExercise, t, ui]);

  const allDietPlans = useMemo(() => dietQuery.data?.data?.dietPlans ?? [], [dietQuery.data?.data?.dietPlans]);
  const pendingDeletions = useMemo(() => allDietPlans.filter((p) => Boolean(p.deletionRequested)), [allDietPlans]);

  const approveDeletion = useCallback(async (id: string) => {
    const ok = await confirm({ title: t('CONFIRM_APPROVE_DELETION_TITLE'), message: t('CONFIRM_APPROVE_DELETION_MESSAGE'), confirmText: t('CONFIRM_APPROVE_DELETION_CTA'), type: 'danger' });
    if (!ok) return;
    const keyId = `diet:${id}`;
    const idempotencyKey = deletionIdempotencyKeys.current.get(keyId) ?? ManagerInfrastructureIdempotency();
    deletionIdempotencyKeys.current.set(keyId, idempotencyKey);
    try {
      const response = await mutations.removeDiet.mutateAsync({ id, idempotencyKey });
      deletionIdempotencyKeys.current.delete(keyId);
      ui.showToast(response.message || t('TEXT_DELETION_APPROVED_TOAST'), 'success');
    } catch (error) { ui.showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); }
  }, [confirm, mutations.removeDiet, t, ui]);

  const rejectDeletion = useCallback(async (id: string) => {
    const ok = await confirm({ title: t('CONFIRM_REJECT_DELETION_TITLE'), message: t('CONFIRM_REJECT_DELETION_MESSAGE'), confirmText: t('TEXT_REJECT_REQUEST_CTA'), type: 'warning' });
    if (!ok) return;
    const targetDiet = allDietPlans.find((d) => d.id === id);
    if (!targetDiet) return;
    const keyId = `reject:${id}`;
    const idempotencyKey = deletionIdempotencyKeys.current.get(keyId) ?? ManagerInfrastructureIdempotency();
    deletionIdempotencyKeys.current.set(keyId, idempotencyKey);
    try {
      await mutations.saveDiet.mutateAsync({ id, data: { ...targetDiet, deletionRequested: false, deletionReason: undefined }, idempotencyKey });
      deletionIdempotencyKeys.current.delete(keyId);
      ui.showToast(t('TEXT_DELETION_REJECTED_TOAST'), 'info');
    } catch (error) { ui.showToast(ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')), 'error'); }
  }, [allDietPlans, confirm, mutations.saveDiet, t, ui]);

  const activeQuery = view === 'exercises' ? exerciseQuery : dietQuery;
  return {
    view, setView,
    dietPlans: allDietPlans, totalDietPlans: dietQuery.data?.data?.total ?? 0,
    exercises: exerciseQuery.data?.data?.exercises ?? [], totalExercises: exerciseQuery.data?.data?.total ?? 0,
    pendingDeletions, approveDeletion, rejectDeletion,
    isPending: activeQuery.isPending, isFetching: activeQuery.isFetching, isError: activeQuery.isError,
    errorMessage: activeQuery.error ? ManagerInfrastructureGetErrorMessage(activeQuery.error, t('TEXT_GENERIC_ERROR')) : '',
    saving: mutations.saveDiet.isPending || mutations.removeDiet.isPending || mutations.saveExercise.isPending || mutations.removeExercise.isPending,
    toast: ui.toast, search, debouncedSearch, setSearch, clearFilters, currentPage, setCurrentPage,
    showToast: ui.showToast, hideToast: ui.hideToast, loadAll: async () => { await activeQuery.refetch(); },
    showDietModal: ui.showDietModal, setShowDietModal: ui.setShowDietModal, editDietId: ui.editDietId, editDietData: ui.editDietData,
    openAddDiet: ui.openAddDiet, openEditDiet: ui.openEditDiet, saveDietPlan, deleteDietPlan, clearDietIntentKey,
    showExerciseModal: ui.showExerciseModal, setShowExerciseModal: ui.setShowExerciseModal, editExerciseId: ui.editExerciseId, editExerciseData: ui.editExerciseData,
    openAddExercise: ui.openAddExercise, openEditExercise: ui.openEditExercise, saveExercise, deleteExercise, clearExerciseIntentKey,
  };
}

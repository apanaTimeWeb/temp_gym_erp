// DATA FLOW: URL search params & UI store → useManagerTrainerScheduleLogic → query/mutation hooks → schedule UI.
'use client';

import { useCallback, useMemo, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { MANAGER_TRAINER_SCHEDULE_VIEW_QUERY_PARAM } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/constants/manager_trainer_schedule_view.constants';
import { useManagerTrainerScheduleDebounce } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleLocalDebounce';
import { useManagerTrainerScheduleMutations } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleMutations';
import { useManagerTrainerScheduleQuery } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleQueries';
import { useManagerTrainerScheduleUiStore } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/state/useManagerTrainerScheduleUiStore';
import type { CreateShiftDto, ManagerTrainerScheduleViewModel, ShiftDay, TrainerShift } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule.types';
import type { ManagerTrainerScheduleViewId } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/types/manager_trainer_schedule_view.types';
import { ManagerTrainerScheduleBuildViewSearchParams } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleBuildViewSearchParams';
import { ManagerTrainerScheduleDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleDomainError';
import { getManagerTrainerScheduleErrorMessage } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleErrorToast';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleLocalIdempotency';
import { resolveManagerTrainerScheduleView } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleResolveView';

const SCHEDULE_SEARCH_DEBOUNCE_MS = 300;

/**
 * @description Coordinates URL-backed schedule search/day/view state, idempotent shift CRUD, and UI store actions.
 * @dependencies Uses module-local debounce, idempotency, domain error, query, mutation, and Zustand UI store hooks.
 * @edge-case Reuses the same Idempotency-Key across retries of the same confirmed shift payload and surfaces safe domain error text only.
 */
export function useManagerTrainerScheduleLogic(): ManagerTrainerScheduleViewModel {
  const t = useTranslations('MANAGER_TRAINER_SCHEDULE');
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const ui = useManagerTrainerScheduleUiStore();
  const saveKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const deleteKeyByIdRef = useRef(new Map<string, string>());
  const view = resolveManagerTrainerScheduleView(searchParams.get(MANAGER_TRAINER_SCHEDULE_VIEW_QUERY_PARAM));
  const setView = useCallback((nextView: ManagerTrainerScheduleViewId) => {
    const query = ManagerTrainerScheduleBuildViewSearchParams(searchParams.toString(), nextView);
    router.replace(`${pathname}?${query}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const search = searchParams.get('search') ?? '';
  const selectedDay = (searchParams.get('day') as ShiftDay | 'All') ?? 'All';
  const debouncedSearch = useManagerTrainerScheduleDebounce(search, SCHEDULE_SEARCH_DEBOUNCE_MS);

  const setSearch = useCallback((val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val) params.set('search', val);
    else params.delete('search');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const setSelectedDay = useCallback((val: ShiftDay | 'All') => {
    const params = new URLSearchParams(searchParams.toString());
    if (val !== 'All') params.set('day', val);
    else params.delete('day');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const clearFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('search');
    params.delete('day');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const filters = useMemo(
    () => ({ ...(debouncedSearch ? { search: debouncedSearch } : {}), ...(selectedDay !== 'All' ? { day: selectedDay } : {}) }),
    [debouncedSearch, selectedDay],
  );
  const scheduleQuery = useManagerTrainerScheduleQuery(filters);

  const openAddShift = useCallback((trainerId: string) => {
    saveKeyRef.current = null;
    ui.openAddShift(trainerId);
  }, [ui]);

  const openEditShift = useCallback((shift: TrainerShift) => {
    saveKeyRef.current = null;
    ui.openEditShift(shift);
  }, [ui]);

  const closeShiftModal = useCallback(() => {
    saveKeyRef.current = null;
    ui.closeShiftModal();
  }, [ui]);

  const scheduleMutations = useManagerTrainerScheduleMutations();
  const saving = scheduleMutations.create.isPending || scheduleMutations.update.isPending || scheduleMutations.remove.isPending;
  const trainers = scheduleQuery.data?.trainers ?? [];
  const kpis = scheduleQuery.data?.kpis ?? null;
  const error = scheduleQuery.isError ? getManagerTrainerScheduleErrorMessage(scheduleQuery.error, t('TEXT_GENERIC_ERROR')) : '';

  const saveShift = useCallback(async (data: CreateShiftDto) => {
    const signature = JSON.stringify({ editId: ui.shiftModal.editShift?.id ?? null, data });
    const current = saveKeyRef.current;
    const idempotencyKey = current?.signature === signature ? current.key : ManagerInfrastructureIdempotency();
    saveKeyRef.current = { signature, key: idempotencyKey };
    const response = ui.shiftModal.editShift
      ? await scheduleMutations.update.mutateAsync({ id: ui.shiftModal.editShift.id, body: data, idempotencyKey })
      : await scheduleMutations.create.mutateAsync({ body: data, idempotencyKey });
    if (!response.success) throw new ManagerTrainerScheduleDomainError(response.message || t('TEXT_GENERIC_ERROR'));
    saveKeyRef.current = null;
    closeShiftModal();
  }, [closeShiftModal, scheduleMutations.create, scheduleMutations.update, t, ui.shiftModal.editShift]);

  const deleteShift = useCallback(async (id: string) => {
    const idempotencyKey = deleteKeyByIdRef.current.get(id) ?? ManagerInfrastructureIdempotency();
    deleteKeyByIdRef.current.set(id, idempotencyKey);
    const response = await scheduleMutations.remove.mutateAsync({ id, idempotencyKey });
    if (!response.success) throw new ManagerTrainerScheduleDomainError(response.message || t('TEXT_GENERIC_ERROR'));
    deleteKeyByIdRef.current.delete(id);
    return response;
  }, [scheduleMutations.remove, t]);

  return {
    trainers,
    kpis,
    view,
    setView,
    status: scheduleQuery.status,
    error,
    toast: ui.toast,
    showToast: ui.showToast,
    hideToast: ui.hideToast,
    loadAll: async () => { await scheduleQuery.refetch(); },
    isFetching: scheduleQuery.isFetching,
    selectedDay,
    setSelectedDay,
    search,
    setSearch,
    clearFilters,
    shiftModal: ui.shiftModal,
    openAddShift,
    openEditShift,
    closeShiftModal,
    saving,
    saveShift: async (data) => { await saveShift(data); },
    deleteShift: async (id) => { await deleteShift(id); },
  };
}

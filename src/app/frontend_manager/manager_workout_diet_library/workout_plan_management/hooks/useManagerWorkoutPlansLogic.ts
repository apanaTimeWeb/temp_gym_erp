// DATA FLOW: URL parameters and user input → derived module state → consuming module-owned UI.
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import { useManagerWorkoutPlansUiStore } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/state/useManagerWorkoutPlansUiStore';
import type { ManagerWorkoutPlansViewModel } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/types/manager_workout_plans_view_model.types';

/**
 * @description Coordinates workout feature state and URL-synchronized filter/pagination state.
 * @dependencies Uses useManagerWorkoutPlansUiStore and Next.js navigation primitives.
 * @edge-case Preserves shareable filter, search, and pagination state in the URL and supports single-transition filter clearing.
 */
export function useManagerWorkoutPlansLogic(): ManagerWorkoutPlansViewModel {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ui = useManagerWorkoutPlansUiStore();

  const updateUrl = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      const isDefault = !value || (key === 'level' && value === 'ALL') || (key === 'page' && value === '1');
      if (isDefault) params.delete(key);
      else params.set(key, value);
      if (key !== 'page') params.delete('page');
      router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const setSearch = useCallback((value: string) => updateUrl('search', value), [updateUrl]);
  const setLevelFilter = useCallback((value: string) => updateUrl('level', value), [updateUrl]);
  const setCurrentPage = useCallback((value: number) => updateUrl('page', String(Math.max(1, value))), [updateUrl]);
  const clearFilters = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('search');
    params.delete('level');
    params.delete('page');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const currentPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  return {
    search: searchParams.get('search') || '',
    setSearch,
    levelFilter: searchParams.get('level') || 'ALL',
    setLevelFilter,
    currentPage,
    setCurrentPage,
    clearFilters,
    showWkModal: ui.showWkModal,
    setShowWkModal: ui.setShowWkModal,
    editWkId: ui.editWkId,
    wkForm: ui.wkForm,
    setWkForm: ui.setWkForm,
    openAddWk: ui.openAddWk,
    openEditWk: ui.openEditWk,
  };
}

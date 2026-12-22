"use client";
// RESPONSIBILITY: Owns Diet Library query state, URL filters, modal UI state, and trainer-safe mutations.
// DATA FLOW: URL filters -> TanStack Query -> TrainerLibraryApi -> TrainerLibraryDietGrid.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import {
  TrainerLibraryApi,
  TrainerLibraryApiError,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/api/TrainerCoachingDietLibraryAndAssignmentsApi';
import { TRAINER_LIBRARY_GOALS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsConstants';
import { TRAINER_LIBRARY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsQueryKeys';
import { useTrainerLibraryDiet } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/useTrainerCoachingDietLibraryAndAssignmentsDiet';
import { useTrainerLibraryMutations } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/useTrainerCoachingDietLibraryAndAssignmentsMutations';
import { useTrainerInfrastructureDebounce } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/TrainerCoachingDietLibraryAndAssignmentsuseTrainerInfrastructureDebounce';
import { TrainerLibraryParsePage } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsParsePage';
import { resolveDietLibraryQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsQueryScope';
import type {
  TrainerLibraryFilterGoal,
  TrainerLibraryLogicReturn,
  TrainerLibrarySortDirection,
  TrainerLibrarySortField,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

/** Manages Trainer Diet Library filter synchronization, scoped queries, and plan save/delete-request commands. */
export function useTrainerLibraryLogic(): TrainerLibraryLogicReturn {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const urlSearch = searchParams.get('search') ?? '';
  const [search, setLocalSearch] = useState(urlSearch);
  const lastUrlSearchRef = useRef(urlSearch);
  const debouncedSearch = useTrainerInfrastructureDebounce(search, 300);
  const requestedGoal = searchParams.get('goal');
  const filterGoal: TrainerLibraryFilterGoal | 'All' =
    requestedGoal && TRAINER_LIBRARY_GOALS.some((g) => g.value === requestedGoal)
      ? (requestedGoal as TrainerLibraryFilterGoal)
      : 'All';
  const currentPage = TrainerLibraryParsePage(searchParams.get('page'));
  const rawSortBy = searchParams.get('sortBy') ?? 'name';
  const sortBy: TrainerLibrarySortField = ['name', 'calories', 'protein'].includes(rawSortBy)
    ? (rawSortBy as TrainerLibrarySortField)
    : 'name';
  const sortDirection: TrainerLibrarySortDirection = searchParams.get('sortDirection') === 'desc' ? 'desc' : 'asc';
  const scope = resolveDietLibraryQueryScope();

  // Effect contract: canonicalize out-of-range or malformed page query params.
  useEffect(() => {
    const pageParam = searchParams.get('page');
    if (pageParam === null || pageParam === String(currentPage)) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(currentPage));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [currentPage, pathname, router, searchParams]);

  const query = useQuery({
    queryKey: TRAINER_LIBRARY_QUERY_KEYS.dietPlans(
      { search: debouncedSearch, goal: filterGoal === 'All' ? undefined : filterGoal, page: currentPage, sortBy, sortDirection },
      scope,
    ),
    queryFn: async () => {
      const params: Record<string, string> = { page: String(currentPage), limit: '10', sortBy, sortDirection };
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterGoal !== 'All') params.goal = filterGoal;
      return TrainerLibraryApi.fetchDietPlans(params);
    },
  });

  // Effect contract: external URL/history changes win; only settled local edits write search back to the URL.
  useEffect(() => {
    if (urlSearch !== lastUrlSearchRef.current) {
      lastUrlSearchRef.current = urlSearch;
      setLocalSearch(urlSearch);
      return;
    }
    if (debouncedSearch !== search || debouncedSearch === urlSearch) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedSearch) params.set('search', debouncedSearch); else params.delete('search');
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [debouncedSearch, pathname, router, search, searchParams, urlSearch]);

  const setSearch = useCallback((value: string) => setLocalSearch(value), []);
  const setUrlParam = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'All') params.set(key, value); else params.delete(key);
    if (key !== 'page') params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const setFilterGoal = useCallback((value: TrainerLibraryFilterGoal | 'All') => setUrlParam('goal', value), [setUrlParam]);
  const setSort = useCallback((field: TrainerLibrarySortField) => {
    const params = new URLSearchParams(searchParams.toString());
    const nextDirection: TrainerLibrarySortDirection = sortBy === field && sortDirection === 'asc' ? 'desc' : 'asc';
    params.set('sortBy', field);
    params.set('sortDirection', nextDirection);
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams, sortBy, sortDirection]);
  const setCurrentPage = useCallback((page: number) => setUrlParam('page', String(page)), [setUrlParam]);
  const loadAll = useCallback(async () => { await query.refetch(); }, [query]);
  const dietLogic = useTrainerLibraryDiet();
  const mutations = useTrainerLibraryMutations();
  const [saveErrorMessage, setSaveErrorMessage] = useState<string | undefined>();

  const saveDietPlan = useCallback(async (data: Record<string, unknown>, idempotencyKey: string) => {
    setSaveErrorMessage(undefined);
    try {
      if (dietLogic.formDietPlan?.id) {
        await mutations.updateDietPlan({ id: dietLogic.formDietPlan.id, data, idempotencyKey });
      } else {
        await mutations.createDietPlan({ data, idempotencyKey });
      }
      dietLogic.closeFormModal();
      await query.refetch();
    } catch (err) {
      setSaveErrorMessage(err instanceof TrainerLibraryApiError ? err.message : undefined);
      throw err;
    }
  }, [dietLogic, mutations, query]);

  const requestDietPlanDeletion = useCallback(async (id: string, reason: string, idempotencyKey: string) => {
    setSaveErrorMessage(undefined);
    try {
      await mutations.requestDietPlanDeletion({ id, reason, idempotencyKey });
      dietLogic.closeDeleteRequestModal();
      dietLogic.closeDietModal();
      await query.refetch();
    } catch (err) {
      setSaveErrorMessage(err instanceof TrainerLibraryApiError ? err.message : undefined);
      throw err;
    }
  }, [dietLogic, mutations, query]);

  return {
    dietPlans: query.data?.data?.dietPlans ?? [], totalDietPlans: query.data?.data?.total ?? 0,
    isPending: query.isPending, isError: query.isError, isSuccess: query.isSuccess,
    search, debouncedSearch, setSearch, filterGoal, setFilterGoal, sortBy, sortDirection, setSort,
    currentPage, setCurrentPage, loadAll, ...dietLogic, saveDietPlan, requestDietPlanDeletion,
    isSavingPlan: mutations.createDietPlanPending || mutations.updateDietPlanPending || mutations.requestDietPlanDeletionPending,
    saveErrorMessage,
  };
}

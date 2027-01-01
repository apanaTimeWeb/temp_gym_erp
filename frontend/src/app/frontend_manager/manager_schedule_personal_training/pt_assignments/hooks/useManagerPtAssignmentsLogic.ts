// DATA FLOW: URL/local UI state → useManagerPtAssignmentsLogic → module-owned queries & mutations → observable UI result.
'use client';

import { useCallback, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { useManagerPtAssignmentsDebounce } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/hooks/useManagerPtAssignmentsDebounce';
import { useManagerPtAssignmentsMutations } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/hooks/useManagerPtAssignmentsMutations';
import { useManagerPtAssignmentsQueries } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/hooks/useManagerPtAssignmentsQueries';
import type { PtActiveTab } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments.types';
import { getManagerPtAssignmentsErrorMessage } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsErrorToast';
import { resolveManagerPtAssignmentsView } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsResolveView';

const PT_SEARCH_DEBOUNCE_MS = 300;
const PT_EXPIRING_THRESHOLD = 3;

/**
 * @description Coordinates pt_assignments view, URL-backed search/pagination state, queries, and mutations.
 * @dependencies Uses module-local debounce, error helper, resolver, query hook, and mutation hook.
 * @edge-case Preserves independent query error recovery and safe domain-only error copy.
 */
export function useManagerPtAssignmentsLogic() {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const [localSearch, setLocalSearch] = useState<string | null>(null);
  const search = localSearch ?? (searchParams.get('search') || '');

  const setSearch = useCallback((value: string) => {
    setLocalSearch(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set('search', value);
    else params.delete('search');
    params.delete('page');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const clearSearch = useCallback(() => {
    setLocalSearch('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('search');
    params.delete('page');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const debouncedSearch = useManagerPtAssignmentsDebounce(search, PT_SEARCH_DEBOUNCE_MS);
  const limit = Math.max(1, Number.parseInt(searchParams.get('limit') || '10', 10) || 10);

  const setPage = useCallback((page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(Math.max(1, page)));
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const [localTab, setLocalTab] = useState<PtActiveTab | null>(null);
  const activeTab = localTab ?? resolveManagerPtAssignmentsView(searchParams.get('view') ?? searchParams.get('tab'));

  const setActiveTab = useCallback((tab: PtActiveTab) => {
    setLocalTab(tab);
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', tab);
    params.delete('tab');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const { kpisQuery, workloadQuery, packagesQuery, assignmentsQuery, refetchAll } = useManagerPtAssignmentsQueries(currentPage, limit, debouncedSearch);
  const ptMutations = useManagerPtAssignmentsMutations();

  const assignments = useMemo(
    () => assignmentsQuery.data?.assignments ?? [],
    [assignmentsQuery.data?.assignments],
  );
  const totalAssignments = assignmentsQuery.data?.total ?? 0;
  const expiringPackages = useMemo(
    () => assignments.filter((assignment) => assignment.sessionsRemaining <= PT_EXPIRING_THRESHOLD && assignment.sessionsRemaining > 0),
    [assignments],
  );

  const isPending = [kpisQuery, workloadQuery, packagesQuery, assignmentsQuery].some((query) => query.isPending);
  const isFetching = [kpisQuery, workloadQuery, packagesQuery, assignmentsQuery].some((query) => query.isFetching);
  const isError = [kpisQuery, workloadQuery, packagesQuery, assignmentsQuery].some((query) => query.isError);
  const ptQueryError = [kpisQuery.error, workloadQuery.error, packagesQuery.error, assignmentsQuery.error].find(Boolean);
  const errorMessage = ptQueryError ? getManagerPtAssignmentsErrorMessage(ptQueryError, t('TEXT_GENERIC_ERROR')) : '';

  return {
    activeTab,
    setActiveTab,
    packages: packagesQuery.data ?? [],
    assignments,
    totalAssignments,
    currentPage,
    limit,
    search,
    setSearch,
    clearSearch,
    setPage,
    kpis: kpisQuery.data ?? null,
    workload: workloadQuery.data ?? [],
    expiringPackages,
    isPending,
    isFetching,
    isError,
    errorMessage,
    refetchAll,
    handleMarkSession: ptMutations.handleMarkSession,
    markingId: ptMutations.markingId,
    createAssignment: ptMutations.createAssignment,
    assignmentSaving: ptMutations.assignmentSaving,
  };
}

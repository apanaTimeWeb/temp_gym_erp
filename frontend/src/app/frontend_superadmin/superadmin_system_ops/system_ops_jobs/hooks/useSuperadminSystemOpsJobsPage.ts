'use client';
// DATA FLOW: Superadmin UI -> useSuperadminSystemOpsJobsPage -> Superadmin module API/state -> consuming component
// RESPONSIBILITY: Logic hook for the Background Jobs page. Owns data-fetching, filter state, pagination, and action handlers.

import { useCallback, useEffect, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { jobsApi } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/api/superadmin_system_ops_jobs.api';
import { SUPERADMIN_JOBS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/api/superadmin_system_ops_jobs.query_keys';
import {
  SUPERADMIN_JOBS_FILTER_QUEUE_CODES,
  SUPERADMIN_JOBS_FILTER_STATUS_CODES,
  SUPERADMIN_JOBS_PAGE_SIZE,
  SUPERADMIN_JOBS_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs.constants';
import {
  SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS,
  SUPERADMIN_JOBS_STATUS_FILTER_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs_filter_options.constants';
import { useSuperadminSystemOpsJobsMutations } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/hooks/useSuperadminSystemOpsJobsMutations';
import { useSuperadminSystemOpsJobsSelection } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/hooks/useSuperadminSystemOpsJobsSelection';
import { sanitizeSuperadminJobsMessage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFeedback';

import type {
  SuperadminSystemOpsJobsBackgroundJob,
  SuperadminSystemOpsJobsQueueFilter,
  SuperadminSystemOpsJobsStatusFilter,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs.types';
import type { SuperadminSystemOpsJobsPageReturn } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs_page.types';

/** Logic hook for the Background Jobs page: URL-synced filters, scoped query caching, pagination, selection, and actions. */
export function useSuperadminSystemOpsJobsPage(): SuperadminSystemOpsJobsPageReturn {
  const t = useTranslations('superadmin_system_ops_jobs');
  const { user } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const getParam = useCallback((key: string, fallback: string) => searchParams.get(key) ?? fallback, [searchParams]);
  const setParams = useCallback((updates: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value == null || value === '') next.delete(key);
      else next.set(key, value);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);
  const cacheScope = useMemo(() => ({ userId: user?.id, role: user?.role, tenantId: user?.tenantId }), [user?.id, user?.role, user?.tenantId]);
  const requestedStatusFilter = getParam('statusFilter', SUPERADMIN_JOBS_FILTER_STATUS_CODES.ALL);
  const requestedQueueFilter = getParam('queueFilter', SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL);
  const statusFilter = SUPERADMIN_JOBS_STATUS_FILTER_OPTIONS.some((option) => option.value === requestedStatusFilter)
    ? (requestedStatusFilter as SuperadminSystemOpsJobsStatusFilter)
    : SUPERADMIN_JOBS_FILTER_STATUS_CODES.ALL;
  const queueFilter = SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS.some((option) => option.value === requestedQueueFilter)
    ? (requestedQueueFilter as SuperadminSystemOpsJobsQueueFilter)
    : SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL;
  const requestedPage = Number(getParam('page', '1'));
  const currentPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const ITEMS_PER_PAGE = SUPERADMIN_JOBS_PAGE_SIZE;

  const setStatusFilter = useCallback(
    (value: SuperadminSystemOpsJobsStatusFilter) => {
      const safeValue = SUPERADMIN_JOBS_STATUS_FILTER_OPTIONS.some((option) => option.value === value)
        ? value
        : SUPERADMIN_JOBS_FILTER_STATUS_CODES.ALL;
      setParams({ statusFilter: safeValue, page: '1' });
    },
    [setParams],
  );

  const setQueueFilter = useCallback(
    (value: SuperadminSystemOpsJobsQueueFilter) => {
      const safeValue = SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS.some((option) => option.value === value)
        ? value
        : SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL;
      setParams({ queueFilter: safeValue, page: '1' });
    },
    [setParams],
  );

  const setCurrentPage = useCallback((page: number) => setParams({ page: String(page) }), [setParams]);

  const { selectedJobIds, setSelectedJobIds, inspectJob, setInspectJob, toggleSelection, toggleAll } =
    useSuperadminSystemOpsJobsSelection();

  const queryParams: Record<string, string> = {
    page: String(currentPage),
    limit: String(ITEMS_PER_PAGE),
    ...(statusFilter !== SUPERADMIN_JOBS_FILTER_STATUS_CODES.ALL && { status: statusFilter }),
    ...(queueFilter !== SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL && { queue: queueFilter }),
  };

  const { data: fetchPayload, isPending, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_JOBS_QUERY_KEYS.scopedList(cacheScope, queryParams),
    queryFn: async () => {
      const response = await jobsApi.fetchJobs(queryParams);
      if (!response.success) throw new Error(sanitizeSuperadminJobsMessage(response.message, t('ui.error_loading_jobs_please_try_again_e2a0e60'), response.statusCode));
      return { response, fetchedAtMs: Date.now() };
    },
  });
  const fetchRes = fetchPayload?.response;
  const referenceNowMs = fetchPayload?.fetchedAtMs ?? 0;

  const rawJobs: SuperadminSystemOpsJobsBackgroundJob[] = useMemo(() => fetchRes?.data ?? [], [fetchRes?.data]);
  const total =
    (fetchRes as { meta?: { total?: number } } | undefined)?.meta?.total ?? rawJobs.length;

  const metrics = useMemo(() => {
    const cutoff24h = referenceNowMs - 24 * 60 * 60 * 1000;
    const occurredWithin24h = (job: SuperadminSystemOpsJobsBackgroundJob) => {
      if (!job.finishedAt) return false;
      const eventAt = Date.parse(job.finishedAt);
      return Number.isFinite(eventAt) && eventAt >= cutoff24h && eventAt <= referenceNowMs;
    };
    return {
      activeJobs: rawJobs.filter((job) => job.status === SUPERADMIN_JOBS_STATUS_CODES.ACTIVE).length,
      completed24h: rawJobs.filter((job) => job.status === SUPERADMIN_JOBS_STATUS_CODES.COMPLETED && occurredWithin24h(job)).length,
      failed24h: rawJobs.filter((job) => job.status === SUPERADMIN_JOBS_STATUS_CODES.FAILED && occurredWithin24h(job)).length,
      delayed: rawJobs.filter((job) => job.status === SUPERADMIN_JOBS_STATUS_CODES.DELAYED).length,
    };
  }, [rawJobs, referenceNowMs]);

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE) || 1;
  // EFFECT INTENT: Clamp stale out-of-range URL page param after filtered server totals decrease.
  useEffect(() => {
    if (!isPending && currentPage > totalPages) setCurrentPage(totalPages);
  }, [isPending, currentPage, totalPages, setCurrentPage]);

  const mutations = useSuperadminSystemOpsJobsMutations({ setSelectedJobIds, selectedJobIds });

  return {
    isPending,
    isError,
    refetch,
    filteredJobs: rawJobs,
    paginatedJobs: rawJobs,
    currentPage,
    totalPages,
    total,
    setCurrentPage,
    statusFilter,
    setStatusFilter,
    queueFilter,
    setQueueFilter,
    selectedJobIds,
    toggleSelection,
    toggleAll,
    inspectJob,
    setInspectJob,
    ...mutations,
    metrics,
  };
}

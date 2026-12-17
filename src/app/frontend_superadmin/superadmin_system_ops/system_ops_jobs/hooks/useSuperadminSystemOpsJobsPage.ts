'use client';
// DATA FLOW: Superadmin UI -> useSuperadminSystemOpsJobsPage -> Superadmin module API/state -> consuming component
// RESPONSIBILITY: Logic hook for the Background Jobs page. Owns data-fetching, filter state, pagination, and action handlers.

import { useCallback, useEffect, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';

import { useUrlState } from '@/hooks/useUrlState';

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

import type {
  SuperadminSystemOpsJobsBackgroundJob,
  SuperadminSystemOpsJobsQueueFilter,
  SuperadminSystemOpsJobsStatusFilter,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs.types';
import type { SuperadminSystemOpsJobsPageReturn } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs_page.types';

/**
 * @description Logic hook for the Background Jobs page exposing job data, URL-synced filters, pagination, selection, and actions.
 * @dependencies Consumes feature-local API, query keys, selection, and mutation hooks plus URL state infrastructure.
 * @edge-case Clamps out-of-range page params once loaded and computes 24h metrics deterministically via captured reference timestamp.
 */
export function useSuperadminSystemOpsJobsPage(): SuperadminSystemOpsJobsPageReturn {
  const { getParam, setParam } = useUrlState();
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
      setParam('statusFilter', safeValue);
      setParam('page', '1');
    },
    [setParam],
  );

  const setQueueFilter = useCallback(
    (value: SuperadminSystemOpsJobsQueueFilter) => {
      const safeValue = SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS.some((option) => option.value === value)
        ? value
        : SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL;
      setParam('queueFilter', safeValue);
      setParam('page', '1');
    },
    [setParam],
  );

  const setCurrentPage = useCallback((page: number) => setParam('page', String(page)), [setParam]);

  const { selectedJobIds, setSelectedJobIds, inspectJob, setInspectJob, toggleSelection, toggleAll } =
    useSuperadminSystemOpsJobsSelection();

  const queryParams: Record<string, string> = {
    page: String(currentPage),
    limit: String(ITEMS_PER_PAGE),
    ...(statusFilter !== SUPERADMIN_JOBS_FILTER_STATUS_CODES.ALL && { status: statusFilter }),
    ...(queueFilter !== SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL && { queue: queueFilter }),
  };

  const { data: fetchPayload, isPending, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_JOBS_QUERY_KEYS.list(queryParams),
    queryFn: async () => {
      const response = await jobsApi.fetchJobs(queryParams);
      if (!response.success) throw new Error(response.message);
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

// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsJobsMain within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { useTranslations } from 'next-intl';

import Pagination from '@/components/ui/Pagination';

import SuperadminSystemOpsJobsHeader from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsHeader';
import SuperadminSystemOpsJobsJobInspectModal from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsJobInspectModal';
import SuperadminSystemOpsJobsStatsBar from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsStatsBar';
import SuperadminSystemOpsJobsTable from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsTable';
import {
  SUPERADMIN_JOBS_FILTER_QUEUE_CODES,
  SUPERADMIN_JOBS_FILTER_STATUS_CODES,
  SUPERADMIN_JOBS_PAGE_SIZE,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs.constants';
import { useSuperadminSystemOpsJobsPage } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/hooks/useSuperadminSystemOpsJobsPage';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFormatters';

import type { SuperadminSystemOpsJobsStatusFilter } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs.types';

const SKELETON_STAT_KEYS = ['stat-1', 'stat-2', 'stat-3', 'stat-4'] as const;

/**
 * @description Orchestrator for the Background Jobs page using feature-owned query, filter, selection, and modal state.
 * @dependencies useSuperadminSystemOpsJobsPage -> SuperadminSystemOpsJobsHeader + StatsBar + Table + InspectModal
 * @edge-case Preserves documented loading, empty, error, disabled, keyboard, and repeated-action behavior.
 */
export default function SuperadminSystemOpsJobsMain() {
  const t = useTranslations('superadmin_system_ops_jobs');
  const {
    isPending,
    isError: error,
    refetch,
    paginatedJobs,
    currentPage,
    totalPages,
    total,
    setCurrentPage,
    statusFilter,
    setStatusFilter,
    queueFilter,
    setQueueFilter,
    inspectJob,
    setInspectJob,
    isRetrying,
    handleRetryAll,
    handleRetryJob,
    handleCancelJob,
    handleDeleteJob,
    handleClearCompleted,
    metrics,
  } = useSuperadminSystemOpsJobsPage();

  const totalRecords = total ?? paginatedJobs.length;
  const startRow = totalRecords === 0 ? 0 : (currentPage - 1) * SUPERADMIN_JOBS_PAGE_SIZE + 1;
  const endRow = Math.min(currentPage * SUPERADMIN_JOBS_PAGE_SIZE, totalRecords);

  if (isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t('ui.route_loading')}
        className="space-y-6 min-w-0 max-w-full overflow-x-hidden"
        data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-main-page"
      >
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div className="h-8 w-48 max-w-full bg-skeleton-base motion-safe:animate-pulse rounded" />
          <div className="h-8 w-64 max-w-full bg-skeleton-base motion-safe:animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
          {SKELETON_STAT_KEYS.map((key) => (
            <div key={key} className="h-24 bg-skeleton-base motion-safe:animate-pulse rounded-xl border border-border" />
          ))}
        </div>
        <div className="h-96 bg-skeleton-base motion-safe:animate-pulse rounded-xl border border-border" />
      </div>
    );
  }

  if (error) {
    return (
      <section
        className="space-y-3 rounded-xl border border-danger bg-danger-bg p-8 text-center"
        role="alert"
        data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-main-jobs-view-error-state"
      >
        <p className="text-sm font-medium text-danger-text">{t('ui.error_loading_jobs_please_try_again_e2a0e60')}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mx-auto min-h-11 min-w-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-main-jobs-view-error-retry"
        >
          {t('ui.try_again_cb12d14')}
        </button>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <SuperadminSystemOpsJobsHeader
        isRetrying={isRetrying}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        queueFilter={queueFilter}
        setQueueFilter={setQueueFilter}
        onClearCompleted={handleClearCompleted}
        onRetryAll={handleRetryAll}
        onFilterChange={() => setCurrentPage(1)}
      />

      <p className="text-xs text-text-secondary" role="note">
        {t('ui.metrics_scope_note')}
      </p>

      <SuperadminSystemOpsJobsStatsBar
        metrics={metrics}
        selectedStatus={statusFilter as SuperadminSystemOpsJobsStatusFilter}
        onFilterSelect={(status) => {
          setStatusFilter(status as SuperadminSystemOpsJobsStatusFilter);
          setCurrentPage(1);
        }}
      />

      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col min-h-96">
        <SuperadminSystemOpsJobsTable
          jobs={paginatedJobs}
          allJobsFiltered={statusFilter !== SUPERADMIN_JOBS_FILTER_STATUS_CODES.ALL || queueFilter !== SUPERADMIN_JOBS_FILTER_QUEUE_CODES.ALL}
          onInspect={setInspectJob}
          onRetry={handleRetryJob}
          onCancel={handleCancelJob}
          onDelete={handleDeleteJob}
        />
        <div className="border-t border-border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card">
          <p className="text-xs text-text-secondary" aria-live="polite">
            {t('ui.showing_range', {
              start: formatNumber(startRow),
              end: formatNumber(endRow),
              total: formatNumber(totalRecords),
            })}
          </p>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-main-ops-jobs-main-pagination"
          />
        </div>
      </div>

      {inspectJob ? <SuperadminSystemOpsJobsJobInspectModal job={inspectJob} onClose={() => setInspectJob(null)} /> : null}
    </div>
  );
}

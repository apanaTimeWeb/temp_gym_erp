// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsJobsTable within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Eye, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import Tooltip from '@/components/ui/Tooltip';
import { displayValue } from '@/lib/display_value';

import SuperadminSystemOpsJobsEmptyState from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/components/SuperadminSystemOpsJobsEmptyState';
import { SUPERADMIN_JOBS_STATUS_CODES, SUPERADMIN_JOBS_STATUS_STYLES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs.constants';
import { formatDateTime, formatDuration } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFormatters';

import type { SuperadminSystemOpsJobsTableProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs_table.types';

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-start max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/**
 * @description Renders the background-job table with inspection, retry, cancel, and delete actions.
 * @dependencies Consumes typed job data and callbacks from the feature page orchestration without owning server state.
 * @edge-case Empty and filtered-empty states delegate to SuperadminSystemOpsJobsEmptyState while keyboard row activation mirrors pointer activation.
 */
export default function SuperadminSystemOpsJobsTable({
  jobs,
  allJobsFiltered,
  onInspect,
  onRetry,
  onCancel,
  onDelete,
}: SuperadminSystemOpsJobsTableProps) {
  const t = useTranslations('superadmin_system_ops_jobs');

  return (
    <div className="flex flex-col flex-1">
      <div className="overflow-x-auto flex-1">
        <table className={`w-full text-start border-collapse min-w-full ${MOBILE_CARD_TABLE_CLASSES}`}>
          <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
            <tr className="border-b border-border text-sm" data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-table-jobs-table-action-1">
              <th className="sticky start-0 z-10 bg-header border-b border-e border-border p-4 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-40">
                {t('ui.job_id_0e9172b')}
              </th>
              <th className="border-b border-border p-4 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-28">
                {t('ui.queue_9cd7e3f')}
              </th>
              <th className="border-b border-border p-4 font-bold text-text-secondary text-xs uppercase tracking-wider text-start">
                {t('ui.task_error_1fb40b6')}
              </th>
              <th className="border-b border-border p-4 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-28">
                {t('ui.status_b5bd428')}
              </th>
              <th className="border-b border-border p-4 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-40">
                {t('ui.timing_bcdb348')}
              </th>
              <th className="border-b border-border p-4 font-bold text-text-secondary text-xs uppercase tracking-wider text-end w-36">
                {t('ui.actions_0290a3d')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {jobs.length === 0 ? (
              <SuperadminSystemOpsJobsEmptyState isFiltered={allJobsFiltered} />
            ) : (
              jobs.map((job, index) => {
                const statusKey = job.status as keyof typeof SUPERADMIN_JOBS_STATUS_STYLES;
                return (
                  <tr
                    key={job.id}
                    tabIndex={0}
                    aria-label={t('ui.a11y_inspect_job', { id: job.id })}
                    data-testid={`superadmin_system_ops_jobs-table-${job.id}-inspect`}
                    onClick={() => onInspect(job)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onInspect(job);
                      }
                    }}
                    className="hover:bg-surface-hover motion-safe:transition-colors group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
                  >
                    <td
                      className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-b border-e border-border p-4 text-xs font-mono text-text-secondary motion-safe:transition-colors"
                      data-mobile-label={t('ui.mobile_job_id')}
                    >
                      <div className="flex items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
                        <Tooltip content={job.id}>
                          <span className="block max-w-32 truncate">{job.id}</span>
                        </Tooltip>
                        <CopyButton value={job.id} label={t('ui.a11y_copy_job_id', { id: job.id })} />
                      </div>
                    </td>
                    <td className="border-b border-border p-4 text-sm font-medium text-text-primary" data-mobile-label={t('ui.mobile_queue')}>
                      {(['billing', 'email', 'webhook', 'database', 'export', 'maintenance'] as string[]).includes(job.queueName)
                        ? t(`ui.queue_${job.queueName}`)
                        : displayValue(job.queueName)}
                    </td>
                    <td className="border-b border-border p-4 text-sm max-w-sm" data-mobile-label={t('ui.mobile_task_error')}>
                      <div className="flex min-w-0 flex-col items-start gap-1">
                        <Tooltip content={job.jobName} className="max-w-full">
                          <span className="block max-w-full truncate font-medium text-text-primary">{displayValue(job.jobName)}</span>
                        </Tooltip>
                        {job.error ? (
                          <Tooltip content={job.error} className="max-w-full">
                            <span className="block max-w-full truncate text-xs text-danger-text">{job.error}</span>
                          </Tooltip>
                        ) : null}
                      </div>
                    </td>
                    <td className="border-b border-border p-4" data-mobile-label={t('ui.mobile_status')}>
                      <div className="flex flex-col items-start gap-1">
                        <span
                          data-testid={`superadmin_system_ops_jobs-status-${job.id}`}
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-bold ${SUPERADMIN_JOBS_STATUS_STYLES[statusKey]}`}
                        >
                          {t(`ui.status_${job.status.toLowerCase()}`)}
                        </span>
                        {job.attempts > 1 ? (
                          <span className="text-xs text-text-secondary">
                            {t('ui.attempts_4b7e006')} {job.attempts}
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="border-b border-border p-4 text-xs text-text-secondary whitespace-nowrap" data-mobile-label={t('ui.mobile_timing')}>
                      <div className="flex min-w-0 flex-col items-start gap-0.5">
                        <div>
                          {t('ui.created_a7e5415')} {formatDateTime(job.createdAt)}
                        </div>
                        {job.finishedAt ? (
                          <div>
                            {t('ui.finished_04c8a88')} {formatDateTime(job.finishedAt)}
                          </div>
                        ) : null}
                        <div className="font-mono mt-1 text-text-primary">
                          {t('ui.duration_973f43d')} {formatDuration(job.durationMs)}
                        </div>
                      </div>
                    </td>
                    <td
                      className="border-b border-border p-4 text-end"
                      onClick={(event) => event.stopPropagation()}
                      data-testid={`superadmin_system_ops_jobs-superadminjobstable-click-action-2-${index}`}
                      data-mobile-label={t('ui.mobile_actions')}
                    >
                      <div className="flex items-center justify-end gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 motion-safe:transition-opacity">
                        <button
                          type="button"
                          onClick={() => onInspect(job)}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 text-text-secondary hover:text-primary-text hover:bg-page rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                          title={t('ui.a11y_inspect_job', { id: job.id })}
                          aria-label={t('ui.a11y_inspect_job', { id: job.id })}
                          data-testid={`superadmin_system_ops_jobs-jobs-table-inspect-btn-${index}`}
                        >
                          <Eye size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        {job.status === SUPERADMIN_JOBS_STATUS_CODES.FAILED ? (
                          <button
                            type="button"
                            onClick={() => onRetry(job.id)}
                            className="min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 text-text-secondary hover:text-success-text hover:bg-success-bg rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                            title={t('ui.retry_job_d0ee807')}
                            aria-label={t('ui.a11y_retry_job', { id: job.id })}
                            data-testid={`superadmin_system_ops_jobs-jobs-table-retry-${index}`}
                          >
                            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        ) : null}
                        {job.status === SUPERADMIN_JOBS_STATUS_CODES.ACTIVE ||
                        job.status === SUPERADMIN_JOBS_STATUS_CODES.DELAYED ? (
                          <button
                            type="button"
                            onClick={() => onCancel(job.id)}
                            className="min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 text-text-secondary hover:text-warning-text hover:bg-warning-bg rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                            title={t('ui.cancel_job_57545ef')}
                            aria-label={t('ui.a11y_cancel_job', { id: job.id })}
                            data-testid={`superadmin_system_ops_jobs-jobs-table-cancel-${index}`}
                          >
                            <XCircle size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onDelete(job.id)}
                          disabled={
                            job.status === SUPERADMIN_JOBS_STATUS_CODES.ACTIVE ||
                            job.status === SUPERADMIN_JOBS_STATUS_CODES.DELAYED
                          }
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-1.5 text-text-secondary hover:text-danger-text hover:bg-danger-bg rounded-lg motion-safe:transition-colors disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                          title={t('ui.delete_job_e2ce66b')}
                          aria-label={t('ui.a11y_delete_job', { id: job.id })}
                          data-testid={`superadmin_system_ops_jobs-jobs-table-delete-${index}`}
                        >
                          <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

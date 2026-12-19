// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsJobsJobInspectModal within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { AlertTriangle, Eye, X as XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import { SUPERADMIN_JOBS_STATUS_TEXT_COLORS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs.constants';
import { useSuperadminSystemOpsJobsDialogA11y } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/hooks/useSuperadminSystemOpsJobsDialogA11y';
import { formatDateTime, formatDuration } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFormatters';

import type { SuperadminSystemOpsJobsJobInspectModalProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs_job_inspect_modal.types';

/**
 * @description Renders the background-job inspection modal with timing, error trace, and JSON payload details.
 * @dependencies Consumes the feature-local job entity contract and translated display strings without fetching or mutating data.
 * @edge-case Keeps the close action keyboard reachable and exposes a bounded dialog surface for large payloads.
 */
export default function SuperadminSystemOpsJobsJobInspectModal({ job, onClose }: SuperadminSystemOpsJobsJobInspectModalProps) {
  const t = useTranslations('superadmin_system_ops_jobs');
  const dialogRef = useSuperadminSystemOpsJobsDialogA11y(true, onClose);
  const statusKey = job.status as keyof typeof SUPERADMIN_JOBS_STATUS_TEXT_COLORS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('ui.a11y_inspect_job', { id: job.id })}
      data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-job-inspect-modal-job-inspect-modal-dialog"
      ref={dialogRef}
      className="fixed inset-0 bg-overlay-backdrop z-30 flex items-center justify-center p-4 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in"
    >
      <div className="bg-overlay border border-border rounded-xl w-full max-w-2xl shadow-dialog overflow-hidden flex flex-col max-h-dialog-desktop">
        <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-border bg-card shrink-0">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-text-primary flex flex-wrap items-center gap-2 break-words">
              <Eye size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
              <span>{t('ui.inspect_job_f693aa6')}</span>
              <span className="font-mono text-sm text-text-secondary ms-1 break-all">{job.id}</span>
            </h2>
            <p className="text-sm text-text-secondary mt-1 break-words">
              {t('ui.queue_78d0b4b')} <span className="text-text-primary font-medium">{displayValue(job.queueName)}</span>{' '}
              {t('ui.bull_task_d98c331')} {displayValue(job.jobName)}
            </p>
          </div>
          <button
            type="button"
            data-autofocus="true"
            onClick={onClose}
            aria-label={t('ui.close_inspect_modal_dbc7d72')}
            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-full motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-job-inspect-modal-job-inspect-modal-close"
          >
            <XIcon size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-text-secondary mb-3 uppercase tracking-wider">
              {t('ui.status_amp_timing_bb09a35')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 bg-card border border-border p-4 rounded-xl">
              <div>
                <p className="text-xs text-text-secondary mb-1">{t('ui.status_b5bd428')}</p>
                <p className={`text-sm font-bold ${SUPERADMIN_JOBS_STATUS_TEXT_COLORS[statusKey]}`}>
                  {t(`ui.status_${job.status.toLowerCase()}`)}
                </p>
              </div>
              <div>
                <p className="text-xs text-text-secondary mb-1">{t('ui.attempts_d7d5edb')}</p>
                <p className="text-sm font-medium text-text-primary">{displayValue(job.attempts)}</p>
              </div>
              <div>
                <p className="text-xs text-text-secondary mb-1">{t('ui.created_at_41f38d6')}</p>
                <p className="text-xs text-text-primary">{formatDateTime(job.createdAt)}</p>
              </div>
              <div>
                <p className="text-xs text-text-secondary mb-1">{t('ui.duration_c05ec45')}</p>
                <p className="text-sm text-text-primary font-mono">{formatDuration(job.durationMs)}</p>
              </div>
            </div>
          </div>

          {job.error ? (
            <div>
              <h3 className="text-xs font-semibold text-danger-text mb-3 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t('ui.error_trace_c91bb35')}</span>
              </h3>
              <div className="bg-danger-bg border border-danger text-danger-text p-4 rounded-lg text-sm font-mono overflow-x-auto whitespace-pre-wrap">
                {job.error}
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="text-xs font-semibold text-text-primary mb-3 uppercase tracking-wider">
              {t('ui.job_payload_da3554b')}
            </h3>
            <div className="bg-sidebar border border-border p-4 rounded-lg overflow-x-auto">
              <pre className="text-xs font-mono text-primary-text">
                {JSON.stringify(job.payload ?? { message: t('ui.no_payload_attached_bfb599f') }, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

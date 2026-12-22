// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsJobsHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Filter, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import {
  SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS,
  SUPERADMIN_JOBS_STATUS_FILTER_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/constants/superadmin_system_ops_jobs_filter_options.constants';

import type { SuperadminSystemOpsJobsHeaderProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/types/superadmin_system_ops_jobs_header.types';

/** @description Jobs queue header with status/queue filters and batch retry/clear controls using semantic design tokens. */
export default function SuperadminSystemOpsJobsHeader({
  isRetrying,
  statusFilter,
  setStatusFilter,
  queueFilter,
  setQueueFilter,
  onClearCompleted,
  onRetryAll,
  onFilterChange,
}: SuperadminSystemOpsJobsHeaderProps) {
  const t = useTranslations('superadmin_system_ops_jobs');
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary">{t('ui.background_jobs_d2258b3')}</h1>
          <p className="text-text-secondary mt-1 text-sm">{t('ui.monitor_async_queues_inspect_payloads_and_manage_tas_bb2b26c')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClearCompleted}
            className="min-h-11 bg-input text-text-primary px-4 py-2 rounded-xl font-semibold hover:bg-surface-hover motion-safe:transition-colors border border-border text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-header-superadmin_system_ops_jobs-jobs-header-clear"
          >
            {t('ui.clear_completed_e9bd409')}
          </button>
          <button
            type="button"
            onClick={onRetryAll}
            disabled={isRetrying}
            className="min-h-11 flex items-center gap-2 bg-danger-bg text-danger-text px-4 py-2 rounded-xl font-semibold hover:bg-surface-hover motion-safe:transition-colors border border-danger disabled:opacity-50 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-header-superadmin_system_ops_jobs-jobs-header-retry"
          >
            <RefreshCw size={18} strokeWidth={2} className={isRetrying ? 'motion-safe:animate-spin' : ''} aria-hidden="true" />
            <span>{t('ui.retry_all_failed_d20ff57')}</span>
          </button>
        </div>
      </section>

      <div className="rounded-2xl border border-border bg-card p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true" />
            <div className="w-40 bg-floating border border-border rounded-xl">
              <SearchableDropdown
                data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-header-superadmin_system_ops_jobs-header-SearchableDropdown-50"
                aria-label={t('ui.filter_by_status_label')}
                value={statusFilter}
                onChange={(val) => {
                  const option = SUPERADMIN_JOBS_STATUS_FILTER_OPTIONS.find((item) => item.value === String(val));
                  if (option) setStatusFilter(option.value);
                  onFilterChange();
                }}
                options={SUPERADMIN_JOBS_STATUS_FILTER_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
                className="bg-transparent border-transparent text-sm"
              />
            </div>
          </div>
          <div className="w-40 bg-floating border border-border rounded-xl">
            <SearchableDropdown
              data-testid="superadmin_system_ops_jobs-superadmin-system-ops-jobs-header-superadmin_system_ops_jobs-header-SearchableDropdown-54"
              aria-label={t('ui.filter_by_queue_label')}
              value={queueFilter}
              onChange={(val) => {
                const option = SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS.find((item) => item.value === String(val));
                if (option) setQueueFilter(option.value);
                onFilterChange();
              }}
              options={SUPERADMIN_JOBS_QUEUE_FILTER_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
              className="bg-transparent border-transparent text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

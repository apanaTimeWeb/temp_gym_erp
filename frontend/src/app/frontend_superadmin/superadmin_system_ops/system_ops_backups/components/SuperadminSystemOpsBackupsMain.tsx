// RESPONSIBILITY: Renders and orchestrates SuperadminSystemOpsBackupsMain for the owning Superadmin feature module; presentation stays free of direct API calls.
'use client';

import { Clock, DatabaseBackup, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import Pagination from '@/components/ui/Pagination';
import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SuperadminSystemOpsBackupsErrorBoundary } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsErrorBoundary';
import SuperadminSystemOpsBackupsRestoreModal from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsRestoreModal';
import SuperadminSystemOpsBackupsScheduleModal from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsScheduleModal';
import SuperadminSystemOpsBackupsTable from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsTable';
import SuperadminSystemOpsBackupsTriggerModal from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsTriggerModal';
import { SUPERADMIN_BACKUPS_PAGE_SIZE } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/constants/superadmin_system_ops_backups.constants';
import { SUPERADMIN_BACKUPS_STATUS_FILTER_OPTIONS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/constants/superadmin_system_ops_backups_filter_options.constants';
import { useSuperadminSystemOpsBackupsMainViewModel } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/hooks/useSuperadminSystemOpsBackupsMainViewModel';
import { formatNumber } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/utils/SuperadminSystemOpsBackupsFormatters';

/**
 * @description Renders the Backups page from the feature-owned view-model using semantic design tokens.
 * @dependencies Delegates domain behavior to the feature-local view-model and child modal/table components.
 * @edge-case Preserves documented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 */
export default function SuperadminSystemOpsBackupsMain() {
  const t = useTranslations('superadmin_system_ops_backups');
  const vm = useSuperadminSystemOpsBackupsMainViewModel();
  const filtered = vm.data || [];

  const handleDownload = async (id: string) => {
    try {
      await vm.downloadBackup(id);
    } catch {
      toast.error(t('ui.action_failed_retry'), { id: 'superadmin-backups-download' });
    }
  };

  const totalRecords = vm.total ?? filtered.length;
  const startRow = totalRecords === 0 ? 0 : (vm.currentPage - 1) * SUPERADMIN_BACKUPS_PAGE_SIZE + 1;
  const endRow = Math.min(vm.currentPage * SUPERADMIN_BACKUPS_PAGE_SIZE, totalRecords);

  const renderTableContent = () => {
    if (vm.isPending) {
      return (
        <div
          className="space-y-3 p-6"
          role="status"
          aria-busy="true"
          aria-label={t('ui.route_loading')}
          aria-live="polite"
          data-testid="superadmin_system_ops_backups-list-loading"
        >
          <div className="h-10 rounded-md bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-10 rounded-md bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-10 rounded-md bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      );
    }

    if (vm.isError) {
      return (
        <div className="space-y-3 p-8 text-center" role="alert" data-testid="superadmin_system_ops_backups-list-error">
          <p className="text-sm text-danger-text">{t('ui.error_title')}</p>
          <button
            type="button"
            onClick={() => { void vm.refetch(); }}
            className="min-h-11 min-w-11 rounded-md bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('ui.retry')}
          </button>
        </div>
      );
    }

    return (
      <SuperadminSystemOpsBackupsTable
        paginatedBackups={filtered}
        filteredLength={filtered.length}
        handleDownload={(id: string) => { void handleDownload(id); }}
        handleRestoreClick={vm.handleRestoreClick}
      />
    );
  };

  return (
    <div className="space-y-5" data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-page">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary">{t('ui.tenant_database_backups_7312f67')}</h1>
          <p className="text-text-secondary mt-1 text-sm">{t('ui.manage_automated_pg_dump_snapshots_for_all_isolated__5fd1a3d')}</p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={vm.openScheduleModal}
            className="min-h-11 bg-input text-text-primary px-4 py-2 rounded-xl text-sm font-semibold hover:bg-surface-hover motion-safe:transition-colors border border-border flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-configure-schedule"
          >
            <Clock size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ui.configure_schedule_14b2842')}</span>
          </button>
          <button
            type="button"
            onClick={vm.openTriggerModal}
            disabled={vm.isTriggering}
            className="min-h-11 bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 rounded-xl text-sm font-semibold shadow-card motion-safe:transition-all flex items-center justify-center gap-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
            data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-global-snapshot"
          >
            <DatabaseBackup size={18} strokeWidth={2} aria-hidden="true" />
            <span>{vm.isTriggering ? t('ui.creating_snapshot_ec1115a') : t('ui.global_snapshot_e932710')}</span>
          </button>
        </div>
      </section>

      <SuperadminSystemOpsBackupsErrorBoundary variant="inline">
        <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col min-h-96">
          <div className="p-4 border-b border-border flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-card">
            <div className="relative w-full max-w-md">
              <label htmlFor="superadmin-backups-search" className="sr-only">
                {t('ui.search_by_gym_name_or_database_d36489b')}
              </label>
              <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
              <input
                id="superadmin-backups-search"
                type="text"
                placeholder={t('ui.search_by_gym_name_or_database_d36489b')}
                className="min-h-11 w-full ps-9 pe-11 py-2 bg-input border border-border-input rounded-lg text-sm text-text-primary placeholder:text-text-secondary focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-border-focus motion-safe:transition-all motion-safe:duration-base"
                value={vm.search}
                onChange={(event) => vm.setSearch(event.target.value)}
                data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-search"
              />
              {vm.search ? (
                <button
                  type="button"
                  onClick={() => vm.setSearch('')}
                  className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                  aria-label={t('ui.clear_search_query')}
                >
                  <X size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="w-40 bg-floating border border-border rounded-lg">
                <SearchableDropdown
                  data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-status-filter"
                  aria-label={t('ui.filter_by_status_label')}
                  value={vm.statusFilter}
                  onChange={(value) => vm.setStatusFilter(String(value))}
                  options={SUPERADMIN_BACKUPS_STATUS_FILTER_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
                  className="bg-transparent border-transparent text-sm"
                />
              </div>
              <p className="max-w-xs text-xs text-text-secondary" role="note" data-testid="superadmin_system_ops_backups-type-filter-unavailable">
                {t('ui.type_filter_unavailable_contract')}
              </p>
            </div>
          </div>

          {renderTableContent()}

          <div className="border-t border-border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card">
            <p className="text-xs text-text-secondary" aria-live="polite">
              {t('ui.showing_range', {
                start: formatNumber(startRow),
                end: formatNumber(endRow),
                total: formatNumber(totalRecords),
              })}
            </p>
            <Pagination
              currentPage={vm.currentPage}
              totalPages={vm.totalPages}
              onPageChange={vm.setCurrentPage}
              data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-ops-backups-main-pagination"
            />
          </div>
        </div>
      </SuperadminSystemOpsBackupsErrorBoundary>

      <SuperadminSystemOpsBackupsRestoreModal
        isOpen={vm.restoreModalOpen}
        onClose={vm.closeRestoreModal}
        selectedBackup={vm.selectedBackup}
        restoreConfirmText={vm.restoreConfirmText}
        setRestoreConfirmText={vm.setRestoreConfirmText}
      />
      <SuperadminSystemOpsBackupsTriggerModal isOpen={vm.triggerModalOpen} onClose={vm.closeTriggerModal} />
      <SuperadminSystemOpsBackupsScheduleModal isOpen={vm.scheduleModalOpen} onClose={vm.closeScheduleModal} />
    </div>
  );
}

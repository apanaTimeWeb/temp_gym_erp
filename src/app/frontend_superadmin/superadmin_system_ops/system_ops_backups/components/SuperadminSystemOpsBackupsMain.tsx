// RESPONSIBILITY: Renders and orchestrates SuperadminSystemOpsBackupsMain for the owning Superadmin feature module; presentation stays free of direct API calls.
'use client';
/**
 * RESPONSIBILITY: React component SuperadminSystemOpsBackupsMain owned by the superadmin_system_ops_backups feature boundary.
 * INTENT: Keep this file’s presentation, logic, and state responsibility isolated from unrelated business modules.
 * STATE DEPENDENCIES: Imported hook APIs: useSuperadminSystemOpsBackupsMainViewModel, useTranslations.
 * MODULE DEPENDENCIES: lucide-react, next-intl, sonner, @/components/ui/Pagination, @/components/ui/SearchableDropdown, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsErrorBoundary, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsRestoreModal, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsScheduleModal, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsTable, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsTriggerModal, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/constants/superadmin_system_ops_backups_filter_options.constants, @/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/hooks/useSuperadminSystemOpsBackupsMainViewModel
 * EDGE CASES: Preserve implemented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 * REPAIR CONSTRAINT: Cross-feature business dependencies require explicit documentation; do not move business logic into global UI infrastructure.
 */
// RESPONSIBILITY: Renders the Backups page from the feature-owned view-model; contains no URL parsing, query construction, API calls, mutation orchestration, or modal state transitions.
import { DatabaseBackup, Search, Clock, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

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



/**
 * @description Owns the SuperadminSystemOpsBackupsMain responsibility within the superadmin_role feature boundary.
 * @dependencies Delegates domain behavior to the feature-local dependencies imported by this file.
 * @state Keeps server state in TanStack Query and module UI state in the owning feature state layer where applicable.
 * @edge-cases Preserves documented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 */
export default function SuperadminSystemOpsBackupsMain() {
  const t = useTranslations('superadmin_system_ops_backups');
  const locale = useLocale();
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
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);

  return (<div className="space-y-5" data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-page">
    <section className="relative overflow-hidden rounded-2xl border border-blue-500/35 bg-card dark:bg-gradient-to-br dark:from-[#0E2438] dark:via-[#12192B] dark:to-[#0C1322] p-5 sm:p-6 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#3B82F6] via-[#38BDF8] to-[#10B981]" />
      <div className="min-w-0"><h1 className="superadmin-page-title text-text-primary">{t('ui.tenant_database_backups_7312f67')}</h1><p className="text-secondary mt-1 text-sm">{t('ui.manage_automated_pg_dump_snapshots_for_all_isolated__5fd1a3d')}</p></div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
        <button type="button" onClick={vm.openScheduleModal} className="min-h-10 bg-input text-text-primary px-4 py-2 rounded-xl text-sm font-semibold hover:bg-surface-hover motion-safe:transition-colors border border-border dark:border-white/15 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:active:scale-95 cursor-pointer" data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-configure-schedule"><Clock size={16} strokeWidth={2.2} /> {t('ui.configure_schedule_14b2842')}</button>
        <button type="button" onClick={vm.openTriggerModal} disabled={vm.isTriggering} className="min-h-10 bg-gradient-to-r from-[#FF5A1F] to-[#F97316] hover:brightness-110 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow-[0_4px_14px_rgba(255,90,31,0.3)] motion-safe:transition-all flex items-center justify-center gap-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-safe:active:scale-95 cursor-pointer" data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-global-snapshot"><DatabaseBackup size={16} strokeWidth={2.2} /> {vm.isTriggering ? t('ui.creating_snapshot_ec1115a') : t('ui.global_snapshot_e932710')}</button>
      </div>
    </section>
    <SuperadminSystemOpsBackupsErrorBoundary variant="inline">
      <div className="relative bg-card dark:bg-gradient-to-b dark:from-[#121B2F] dark:to-[#0C1220] border border-border dark:border-blue-500/30 rounded-2xl shadow-card overflow-hidden flex flex-col min-h-96">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#3B82F6] via-[#38BDF8] to-[#FF5A1F] z-30" />
        <div className="p-4 border-b border-border dark:border-white/10 flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center bg-card/50">
          <div className="relative w-full max-w-md">
            <label htmlFor="superadmin-backups-search" className="sr-only">{t('ui.search_by_gym_name_or_database_d36489b')}</label>
            <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" />
            <input
              id="superadmin-backups-search"
              type="text"
              placeholder={t('ui.search_by_gym_name_or_database_d36489b')}
              className="min-h-11 w-full ps-9 pe-8 py-2 bg-input border border-border rounded-lg text-sm text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-focus motion-safe:transition-all motion-safe:duration-base ease-in-out"
              value={vm.search}
              onChange={(e) => vm.setSearch(e.target.value)}
              data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-search"
            />
            {vm.search && (
              <button
                type="button"
                onClick={() => vm.setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-primary p-1 rounded-md cursor-pointer"
                aria-label="Clear search query"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="w-40 border-none bg-floating rounded-lg">
              <SearchableDropdown
                data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-superadmin_system_ops_backups-main-status-filter"
                value={vm.statusFilter}
                onChange={(value) => vm.setStatusFilter(String(value))}
                options={SUPERADMIN_BACKUPS_STATUS_FILTER_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
                className="bg-transparent border-transparent text-sm"
              />
            </div>
            <p className="max-w-xs text-xs text-secondary" role="note" data-testid="superadmin_system_ops_backups-type-filter-unavailable">{t('ui.type_filter_unavailable_contract')}</p>
          </div>
        </div>
        {(() => {
          if (vm.isPending) {
            return (
              <div className="space-y-3 p-6" aria-live="polite" data-testid="superadmin_system_ops_backups-list-loading">
                <div className="h-10 rounded-md bg-skeleton-base motion-safe:animate-pulse"/>
                <div className="h-10 rounded-md bg-skeleton-base motion-safe:animate-pulse"/>
                <div className="h-10 rounded-md bg-skeleton-base motion-safe:animate-pulse"/>
              </div>
            );
          }
          if (vm.isError) {
            return (
              <div className="space-y-3 p-8 text-center" role="alert" data-testid="superadmin_system_ops_backups-list-error">
                <p className="text-sm text-danger">{t('ui.error_title')}</p>
                <button type="button" onClick={() => { void vm.refetch(); }} className="min-h-11 rounded-md bg-primary px-4 py-2 text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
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
        })()}
        <div className="border-t border-border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card">
          <p className="text-xs text-secondary" aria-live="polite">
            Showing <span className="font-semibold text-text-primary">{formatCount(startRow)}</span>–<span className="font-semibold text-text-primary">{formatCount(endRow)}</span> of <span className="font-semibold text-text-primary">{formatCount(totalRecords)}</span> backups
          </p>
          <Pagination currentPage={vm.currentPage} totalPages={vm.totalPages} onPageChange={vm.setCurrentPage} data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-main-ops-backups-main-pagination"/>
        </div>
      </div>
    </SuperadminSystemOpsBackupsErrorBoundary>
    <SuperadminSystemOpsBackupsRestoreModal isOpen={vm.restoreModalOpen} onClose={vm.closeRestoreModal} selectedBackup={vm.selectedBackup} restoreConfirmText={vm.restoreConfirmText} setRestoreConfirmText={vm.setRestoreConfirmText} />
    <SuperadminSystemOpsBackupsTriggerModal isOpen={vm.triggerModalOpen} onClose={vm.closeTriggerModal} />
    <SuperadminSystemOpsBackupsScheduleModal isOpen={vm.scheduleModalOpen} onClose={vm.closeScheduleModal} />
  </div>);
}

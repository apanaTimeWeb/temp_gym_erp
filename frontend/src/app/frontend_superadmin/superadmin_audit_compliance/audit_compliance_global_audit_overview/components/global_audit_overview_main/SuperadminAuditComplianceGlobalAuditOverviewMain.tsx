// RESPONSIBILITY: Orchestrates Global Audit Logs header, actions, URL-synced filters, table, pagination, and boundaries.
'use client';
import { Download, RefreshCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import Pagination from '@/components/ui/Pagination';

import SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_states_and_feedback/SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary';
import SuperadminAuditComplianceGlobalAuditTable from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_tables_and_lists/SuperadminAuditComplianceGlobalAuditOverviewTable';
import SuperadminAuditComplianceGlobalAuditFilters from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/SuperadminAuditComplianceGlobalAuditOverviewFilters';
import { SUPERADMIN_AUDIT_PAGE_SIZE } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';
import { useSuperadminAuditComplianceGlobalAuditOverviewMain } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewMain';
import { resolveSuperadminAuditComplianceGlobalAuditOverviewFeedback } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFeedback';

export default function SuperadminAuditComplianceGlobalAuditOverviewMain() {
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const locale = useLocale();
  const vm = useSuperadminAuditComplianceGlobalAuditOverviewMain();
  const handleExportLogs = () => {
    void vm.requestExport().catch(() => undefined);
  };

  const totalRecords = vm.total ?? vm.logs.length;
  const startRow = totalRecords === 0 ? 0 : (vm.currentPage - 1) * SUPERADMIN_AUDIT_PAGE_SIZE + 1;
  const endRow = Math.min(vm.currentPage * SUPERADMIN_AUDIT_PAGE_SIZE, totalRecords);
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);

  if (vm.isPending) {
    return (
      <div
        className="w-full space-y-6"
        role="status"
        aria-busy="true"
        aria-label={t('ui.global_audit_logs_84dfccdf')}
        data-testid="superadmin-global-audit-loading"
      >
        <div aria-hidden="true" className="h-8 w-56 max-w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
        <div aria-hidden="true" className="h-14 rounded-xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        <div aria-hidden="true" className="h-96 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    );
  }

  if (vm.queryError) {
    const queryErrorMessage = resolveSuperadminAuditComplianceGlobalAuditOverviewFeedback(
      vm.queryError,
      t('ui.global_audit_logs_could_not_be_loaded_a4731105'),
    );

    return (
      <div
        className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-danger-bg p-8 text-center shadow-card"
        role="alert"
        data-testid="superadmin-global-audit-error"
      >
        <p className="font-medium text-danger-text">{queryErrorMessage}</p>
        <button
          type="button"
          onClick={() => void vm.refetch()}
          className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.retry_6327b4e5')}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5" data-testid="superadmin-global-audit-ready">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            {t('ui.global_audit_logs_84dfccdf')}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {t('ui.immutable_security_ledger_for_system_wide_in_cf9942a7')}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void vm.refetch()}
            disabled={vm.isFetching}
            className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-input px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
            {vm.isFetching ? t('ui.refreshing_3c7a1d2e') : t('ui.refresh_5b2e9d1c')}
          </button>
          <button
            type="button"
            onClick={handleExportLogs}
            disabled={vm.isExporting}
            aria-busy={vm.isExporting}
            className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="superadmin-global-audit-export"
          >
            <Download size={18} strokeWidth={2} aria-hidden="true" />
            {vm.isExporting ? t('ui.exporting_6cf5a1d2') : t('ui.request_csv_export')}
          </button>
        </div>
      </section>

      {vm.exportError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-danger-bg p-3 text-danger-text"
        >
          <p>
            {resolveSuperadminAuditComplianceGlobalAuditOverviewFeedback(
              vm.exportError,
              t('ui.export_failed_retry'),
            )}
          </p>
          <button
            type="button"
            className="min-h-11 min-w-11 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            onClick={handleExportLogs}
          >
            {t('ui.retry_6327b4e5')}
          </button>
        </div>
      ) : null}

      <SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary onReset={() => void vm.refetch()}>
        <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <SuperadminAuditComplianceGlobalAuditFilters
            search={vm.search}
            severityFilter={vm.severityFilter}
            actorTypeFilter={vm.actorTypeFilter}
            severityOptions={vm.severityOptions}
            actorTypeOptions={vm.actorTypeOptions}
            setSearch={vm.setSearch}
            setSeverityFilter={vm.setSeverityFilter}
            setActorTypeFilter={vm.setActorTypeFilter}
            onResetFilters={vm.resetFilters}
          />
          <SuperadminAuditComplianceGlobalAuditTable logs={vm.logs} />
          <div className="flex flex-col gap-3 border-t border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-secondary tabular-nums" aria-live="polite">
              {t('ui.showing_records_range', {
                start: formatCount(startRow),
                end: formatCount(endRow),
                total: formatCount(totalRecords),
              })}
            </p>
            <Pagination
              currentPage={vm.currentPage}
              totalPages={vm.totalPages}
              onPageChange={vm.setCurrentPage}
              data-testid="superadmin-global-audit-pagination"
            />
          </div>
        </div>
      </SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary>
    </div>
  );
}

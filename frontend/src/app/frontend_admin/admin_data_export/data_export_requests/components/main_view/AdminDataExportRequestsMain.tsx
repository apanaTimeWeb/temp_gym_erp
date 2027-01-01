"use client";
// RESPONSIBILITY: Route-level orchestrator for Admin Data Export feature.
// DATA FLOW: user controls -> AdminDataExportRequestsMain -> useAdminDataExportRequestsLogic -> AdminDataExportApi.

import { useRef } from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertCircle,
  Building2,
  CheckCircle,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  ADMIN_DATA_EXPORT_DATA_TYPES,
  ADMIN_DATA_EXPORT_FORMATS,
  type AdminDataExportDataType,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';

const DATA_TYPE_LABEL_KEYS: Record<AdminDataExportDataType, string> = {
  Members: 'AdminDataExportPage.dataTypeMembers',
  Payments: 'AdminDataExportPage.dataTypePayments',
  Attendance: 'AdminDataExportPage.dataTypeAttendance',
  Staff: 'AdminDataExportPage.dataTypeStaff',
  'Full Report': 'AdminDataExportPage.dataTypeFullReport',
};
import { AdminDataExportRequestsPresets } from '@/app/frontend_admin/admin_data_export/data_export_requests/components/presets/AdminDataExportRequestsPresets';
import { AdminDataExportRequestsSectionErrorBoundary } from '@/app/frontend_admin/admin_data_export/data_export_requests/components/shell/AdminDataExportRequestsSectionErrorBoundary';
import { useAdminDataExportRequestsLogic } from '@/app/frontend_admin/admin_data_export/data_export_requests/hooks/useAdminDataExportRequestsLogic';

/** Renders live backend-connected Admin Data Export form and dataset presets. */
export default function AdminDataExportRequestsMain() {
  const t = useTranslations('data-export');
  const logic = useAdminDataExportRequestsLogic();
  const fromDateInputRef = useRef<HTMLInputElement>(null);

  const handleCustomExportClick = async () => {
    if (!logic.isDateRangeValid) {
      fromDateInputRef.current?.focus();
    }
    await logic.handleCustomExport();
  };

  return (
    <main data-testid="admin_data_export-admin_data_export-main-state" className="min-h-full p-4 sm:p-6 pb-10 space-y-6">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('AdminDataExportPage.text_title')}</h1>
        <p className="relative mt-1 text-sm text-secondary">{t('AdminDataExportPage.text_description')}</p>
      </header>

      <section className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card space-y-6" aria-labelledby="new-export-heading">
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <FileSpreadsheet size={18} className="text-primary-text shrink-0" aria-hidden="true" strokeWidth={2} />
          <div>
            <h2 id="new-export-heading" className="text-lg font-bold text-text-primary">{t('AdminDataExportPage.newExport')}</h2>
            <p className="text-xs text-secondary">{t('AdminDataExportPage.newExportDesc')}</p>
          </div>
        </div>

        {logic.exportSuccess && (
          <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-xl border border-border bg-success-bg p-3.5 text-sm font-semibold text-success-text">
            <CheckCircle size={18} aria-hidden="true" strokeWidth={2} className="shrink-0" />
            <span>{logic.exportSuccess}</span>
          </div>
        )}

        {logic.exportError && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-border bg-danger-bg p-3.5 text-sm font-semibold text-danger-text">
            <AlertCircle size={18} aria-hidden="true" strokeWidth={2} className="shrink-0" />
            <span>{logic.exportError}</span>
          </div>
        )}

        <div className="space-y-5">
          <div>
            <p className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              {t('AdminDataExportPage.dataTypeLabel')} <span className="text-danger-text">*</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {ADMIN_DATA_EXPORT_DATA_TYPES.map((dt) => {
                const active = logic.selectedDataType === dt;
                return (
                  <button
                    key={dt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => logic.setSelectedDataType(dt)}
                    className={`inline-flex min-h-11 min-w-11 items-center px-4 py-2 rounded-xl text-sm font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ${
                      active
                        ? 'border-primary bg-primary text-on-primary shadow-card'
                        : 'border-border-input bg-surface-highlight text-text-primary hover:bg-surface-hover'
                    }`}
                  >
                    {t(DATA_TYPE_LABEL_KEYS[dt])}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              {t('AdminDataExportPage.exportFormatLabel')} <span className="text-danger-text">*</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {ADMIN_DATA_EXPORT_FORMATS.map((fmt) => {
                const active = logic.selectedFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => logic.setSelectedFormat(fmt)}
                    className={`inline-flex min-h-11 min-w-11 items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ${
                      active
                        ? 'border-primary bg-primary text-on-primary shadow-card'
                        : 'border-border-input bg-surface-highlight text-text-primary hover:bg-surface-hover'
                    }`}
                  >
                    {fmt === 'CSV' && <Database size={18} aria-hidden="true" strokeWidth={2} />}
                    {fmt === 'Excel (.xlsx)' && <FileSpreadsheet size={18} aria-hidden="true" strokeWidth={2} />}
                    {fmt === 'PDF' && <FileText size={18} aria-hidden="true" strokeWidth={2} />}
                    <span>{fmt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-2">
              {t('AdminDataExportPage.targetGymsLabel')} <span className="text-danger-text">*</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={logic.selectedBranchId === ''}
                onClick={() => logic.setSelectedBranchId('')}
                className={`inline-flex min-h-11 min-w-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ${
                  logic.selectedBranchId === ''
                    ? 'border-primary bg-primary text-on-primary shadow-card'
                    : 'border-border-input bg-surface-highlight text-text-primary hover:bg-surface-hover'
                }`}
              >
                <Building2 size={18} aria-hidden="true" strokeWidth={2} />
                <span>{t('AdminDataExportPage.allGymsOption')}</span>
              </button>
              {logic.branches.map((branch) => {
                const active = logic.selectedBranchId === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => logic.setSelectedBranchId(branch.id)}
                    className={`inline-flex min-h-11 min-w-11 items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ${
                      active
                        ? 'border-primary bg-primary text-on-primary shadow-card'
                        : 'border-border-input bg-surface-highlight text-text-primary hover:bg-surface-hover'
                    }`}
                  >
                    <Building2 size={18} aria-hidden="true" strokeWidth={2} />
                    <span>{branch.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="export-from-date" className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                {t('AdminDataExportPage.fromDateLabel')} <span className="text-danger-text">*</span>
              </label>
              <input
                ref={fromDateInputRef}
                id="export-from-date"
                type="date"
                value={logic.fromDate}
                max={logic.toDate || undefined}
                onChange={(e) => logic.setFromDate(e.target.value)}
                aria-invalid={!logic.isDateRangeValid}
                aria-describedby={!logic.isDateRangeValid ? 'export-date-range-error' : undefined}
                className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3.5 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div>
              <label htmlFor="export-to-date" className="block text-xs font-semibold uppercase tracking-wider text-secondary mb-1.5">
                {t('AdminDataExportPage.toDateLabel')} <span className="text-danger-text">*</span>
              </label>
              <input
                id="export-to-date"
                type="date"
                value={logic.toDate}
                min={logic.fromDate || undefined}
                onChange={(e) => logic.setToDate(e.target.value)}
                aria-invalid={!logic.isDateRangeValid}
                aria-describedby={!logic.isDateRangeValid ? 'export-date-range-error' : undefined}
                className="w-full min-h-11 rounded-xl border border-border-input bg-input px-3.5 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>
          {!logic.isDateRangeValid && (
            <p id="export-date-range-error" role="alert" className="text-xs font-medium text-danger-text">
              {t('AdminDataExportPage.invalidDateRange')}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-border pt-4">
          <button
            type="button"
            onClick={logic.handleClear}
            disabled={logic.isBusy}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-border-input bg-surface-highlight px-4 py-2 text-sm font-medium text-secondary hover:text-primary-text hover:bg-surface-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base"
          >
            <RotateCcw size={18} aria-hidden="true" strokeWidth={2} />
            <span>{t('AdminDataExportPage.clear')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCustomExportClick()}
            disabled={logic.isBusy}
            aria-busy={logic.isExporting}
            className="inline-flex min-h-11 min-w-44 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shadow-card motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95"
          >
            {logic.isExporting ? (
              <Loader2 size={18} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" strokeWidth={2} />
            ) : (
              <Download size={18} aria-hidden="true" strokeWidth={2} />
            )}
            <span>{logic.isExporting ? t('AdminDataExportPage.generatingExport') : t('AdminDataExportPage.generateDownload', { format: logic.selectedFormat })}</span>
          </button>
        </div>
      </section>

      <AdminDataExportRequestsSectionErrorBoundary sectionId="presets">
        <AdminDataExportRequestsPresets
          downloadingPreset={logic.downloadingPreset}
          isBusy={logic.isBusy}
          onExportPreset={(presetId) => void logic.handlePresetExport(presetId)}
        />
      </AdminDataExportRequestsSectionErrorBoundary>
    </main>
  );
}

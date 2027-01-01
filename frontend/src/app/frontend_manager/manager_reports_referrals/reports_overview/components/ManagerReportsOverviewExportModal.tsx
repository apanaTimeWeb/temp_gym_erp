// RESPONSIBILITY: Renders report export modal and dispatches idempotent async export requests via module-owned logic hook.
'use client';

import { useMemo, useRef, useState } from 'react';
import { X, Download, RotateCcw, CheckCircle2, FileSpreadsheet, FileText, Database, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerReportsOverviewLogic } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewLogic';
import type { ReportExportRequest } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/types/manager_reports_overview.types';
import { getManagerReportsOverviewErrorMessage } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewErrorToast';

interface ManagerReportsOverviewExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DATA_TYPES: Array<{ value: ReportExportRequest['dataType']; labelKey: string }> = [
  { value: 'Members', labelKey: 'EXPORT_TYPE_MEMBERS' },
  { value: 'Payments', labelKey: 'EXPORT_TYPE_PAYMENTS' },
  { value: 'Attendance', labelKey: 'EXPORT_TYPE_ATTENDANCE' },
  { value: 'Staff', labelKey: 'EXPORT_TYPE_STAFF' },
  { value: 'Full Report', labelKey: 'EXPORT_TYPE_FULL_REPORT' },
];

const FORMAT_OPTIONS: Array<{ value: ReportExportRequest['format']; labelKey: string }> = [
  { value: 'CSV', labelKey: 'EXPORT_FORMAT_CSV' },
  { value: 'Excel (.xlsx)', labelKey: 'EXPORT_FORMAT_EXCEL' },
  { value: 'PDF', labelKey: 'EXPORT_FORMAT_PDF' },
];

export default function ManagerReportsOverviewExportModal({ isOpen, onClose }: ManagerReportsOverviewExportModalProps) {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const { summary, exportReport, isExporting } = useManagerReportsOverviewLogic();
  const [dataType, setDataType] = useState<ReportExportRequest['dataType']>('Full Report');
  const [format, setFormat] = useState<ReportExportRequest['format']>('CSV');
  const [targetGym, setTargetGym] = useState<string>('ALL');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [exportStatusMessage, setExportStatusMessage] = useState<string | null>(null);
  const [exportErrorMessage, setExportErrorMessage] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const fromDateInputRef = useRef<HTMLInputElement>(null);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen, onClose });
  const isDateRangeInvalid = Boolean(fromDate && toDate && fromDate > toDate);

  const branchOptions = useMemo(() => {
    const branches = (summary?.branchComparisons ?? []).map((row) => row.gymBranch);
    return Array.from(new Set(branches));
  }, [summary?.branchComparisons]);

  if (!isOpen) return null;

  const handleClear = () => {
    setDataType('Full Report');
    setFormat('CSV');
    setTargetGym('ALL');
    setFromDate('');
    setToDate('');
    setExportStatusMessage(null);
    setExportErrorMessage(null);
  };

  const handleExport = async () => {
    setExportStatusMessage(null);
    setExportErrorMessage(null);
    if (fromDate && toDate && fromDate > toDate) {
      setExportErrorMessage(t('EXPORT_INVALID_DATE_RANGE'));
      fromDateInputRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      fromDateInputRef.current?.focus();
      return;
    }
    try {
      const response = await exportReport({
        dataType,
        format,
        targetGym,
        fromDate,
        toDate,
      });
      setExportStatusMessage(response.message || t('EXPORT_QUEUED_SUCCESS'));
      if (response.data?.downloadUrl && response.data.downloadUrl.startsWith('/api/')) {
        window.open(response.data.downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (error: unknown) {
      setExportErrorMessage(getManagerReportsOverviewErrorMessage(error, t('ERROR_EXPORT_FALLBACK')));
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manager-export-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-xl bg-overlay border border-border rounded-2xl shadow-dialog max-h-dialog-desktop overflow-y-auto focus-visible:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border bg-overlay">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-subtle text-primary-text">
              <Database size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h2 id="manager-export-modal-title" className="text-lg font-bold text-text-primary">
                {t('EXPORT_MODAL_TITLE')}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                {t('EXPORT_MODAL_SUBTITLE')}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isExporting}
            onClick={onClose}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-text-secondary rounded-lg hover:bg-input hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            aria-label={t('EXPORT_CLOSE_MODAL')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Data Type */}
          <div>
            <p className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              {t('EXPORT_DATA_TYPE_LABEL')} *
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DATA_TYPES.map((typeOption) => (
                <button
                  key={typeOption.value}
                  type="button"
                  onClick={() => setDataType(typeOption.value)}
                  className={`min-h-11 px-3 py-2 rounded-lg text-xs font-medium border text-start motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    dataType === typeOption.value
                      ? 'bg-primary text-on-primary border-primary shadow-card'
                      : 'bg-input text-text-primary border-border hover:border-primary'
                  }`}
                >
                  {t(typeOption.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {/* Export Format */}
          <div>
            <p className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              {t('EXPORT_FORMAT_LABEL')} *
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {FORMAT_OPTIONS.map((fmtOption) => (
                <button
                  key={fmtOption.value}
                  type="button"
                  onClick={() => setFormat(fmtOption.value)}
                  className={`min-h-11 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer ${
                    format === fmtOption.value
                      ? 'bg-primary text-on-primary border-primary shadow-card'
                      : 'bg-input text-text-primary border-border hover:border-primary'
                  }`}
                >
                  {fmtOption.value === 'PDF' ? <FileText size={18} strokeWidth={2} aria-hidden="true" /> : <FileSpreadsheet size={18} strokeWidth={2} aria-hidden="true" />}
                  <span>{t(fmtOption.labelKey)}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Target Gyms */}
          <div>
            <label htmlFor="manager-export-target-gyms" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
              {t('EXPORT_TARGET_BRANCH_LABEL')} *
            </label>
            <select
              id="manager-export-target-gyms"
              value={targetGym}
              onChange={(e) => setTargetGym(e.target.value)}
              className="min-h-11 w-full px-3 py-2 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="ALL">{t('EXPORT_ALL_BRANCHES')}</option>
              {branchOptions.map((gym) => (
                <option key={gym} value={gym}>
                  {gym}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="manager-export-from-date" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                {t('EXPORT_FROM_DATE')}
              </label>
              <input
                ref={fromDateInputRef}
                id="manager-export-from-date"
                data-testid="manager_reports-export-from-date"
                type="date"
                value={fromDate}
                max={toDate || undefined}
                aria-invalid={isDateRangeInvalid || undefined}
                aria-describedby={exportErrorMessage ? 'manager-export-modal-error' : undefined}
                onChange={(e) => setFromDate(e.target.value)}
                className="min-h-11 w-full px-3 py-2 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div>
              <label htmlFor="manager-export-to-date" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
                {t('EXPORT_TO_DATE')}
              </label>
              <input
                id="manager-export-to-date"
                data-testid="manager_reports-export-to-date"
                type="date"
                value={toDate}
                min={fromDate || undefined}
                aria-invalid={isDateRangeInvalid || undefined}
                aria-describedby={exportErrorMessage ? 'manager-export-modal-error' : undefined}
                onChange={(e) => setToDate(e.target.value)}
                className="min-h-11 w-full px-3 py-2 text-sm bg-input border border-border-input rounded-lg text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>

          {/* Error / Success Notifications */}
          {exportErrorMessage && (
            <div id="manager-export-modal-error" role="alert" data-testid="manager_reports-export-modal-error" className="p-3 bg-danger-bg border border-danger rounded-xl text-xs text-danger-text font-medium">
              {exportErrorMessage}
            </div>
          )}
          {exportStatusMessage && (
            <div role="status" data-testid="manager_reports-export-modal-success" className="flex items-center gap-2 p-3 bg-success-bg border border-success rounded-xl text-xs text-success-text font-medium">
              <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
              <span>{exportStatusMessage}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-6 border-t border-border bg-input">
          <button
            type="button"
            onClick={handleClear}
            disabled={isExporting}
            className="min-h-11 flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('EXPORT_CLEAR')}</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isExporting}
              className="min-h-11 px-4 py-2 text-xs font-medium text-text-secondary border border-border-input rounded-lg hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {t('EXPORT_CANCEL')}
            </button>
            <button
              type="button"
              data-testid="manager_reports-export-submit"
              onClick={() => void handleExport()}
              disabled={isExporting}
              aria-busy={isExporting}
              className="min-h-11 min-w-32 flex items-center justify-center gap-2 px-5 py-2 text-xs font-semibold bg-primary text-on-primary rounded-lg shadow-card hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              {isExporting ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Download size={18} strokeWidth={2} aria-hidden="true" />}
              <span>{isExporting ? t('EXPORT_GENERATING') : t('COPY_EXPORT')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


"use client";
// RESPONSIBILITY: Owns form state, date validation, Idempotency-Key generation, and live export submission for Admin Data Export.
// DATA FLOW: user controls -> useAdminDataExportRequestsLogic -> AdminDataExportApi -> backend response / localized error state.

import { useCallback, useMemo, useRef, useState } from 'react';
import { format, subDays } from 'date-fns';
import { useTranslations } from 'next-intl';
import {
  ADMIN_DATA_EXPORT_PRESET_DATASETS,
  type AdminDataExportDataType,
  type AdminDataExportFormat,
  type AdminDataExportTargetGym,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';
import { AdminDataExportApi } from '@/app/frontend_admin/admin_data_export/data_export_requests/api/admin_data_export_requests_api';
import { adminDataExportRequestSchema } from '@/app/frontend_admin/admin_data_export/data_export_requests/schemas/AdminDataExportRequestsSchemas';
import { AdminDataExportRequestsApiResponseError } from '@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportRequestsApiResponse';
import { isSafeExportDownloadUrl, triggerDownload } from '@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportDownloadUtils';

function createDefaultDates() {
  const today = new Date();
  return {
    from: format(subDays(today, 30), 'yyyy-MM-dd'),
    to: format(today, 'yyyy-MM-dd'),
  };
}

/** Coordinates Admin Data Export state and dispatches live export requests via @/lib/api without local fake payloads. */
export function useAdminDataExportRequestsLogic() {
  const t = useTranslations('data-export.AdminDataExportPage');
  const defaults = useMemo(() => createDefaultDates(), []);

  const [selectedDataType, setSelectedDataType] = useState<AdminDataExportDataType>('Members');
  const [selectedFormat, setSelectedFormat] = useState<AdminDataExportFormat>('CSV');
  const [selectedGym, setSelectedGym] = useState<AdminDataExportTargetGym>('All Gyms');
  const [fromDate, setFromDate] = useState(defaults.from);
  const [toDate, setToDate] = useState(defaults.to);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadingPreset, setDownloadingPreset] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const intentKeyRef = useRef<string | null>(null);

  const isDateRangeValid = Boolean(fromDate && toDate && fromDate <= toDate);

  const getOrCreateIntentKey = useCallback(() => {
    if (!intentKeyRef.current) {
      intentKeyRef.current = globalThis.crypto.randomUUID();
    }
    return intentKeyRef.current;
  }, []);

  const clearForm = useCallback(() => {
    setSelectedDataType('Members');
    setSelectedFormat('CSV');
    setSelectedGym('All Gyms');
    setFromDate(defaults.from);
    setToDate(defaults.to);
    setExportSuccess(null);
    setExportError(null);
    intentKeyRef.current = null;
  }, [defaults.from, defaults.to]);

  const executeExport = useCallback(
    async (payload: {
      dataType: AdminDataExportDataType; format: AdminDataExportFormat; targetGym: AdminDataExportTargetGym;
      fromDate: string; toDate: string; presetId?: string;
    }) => {
      const parsed = adminDataExportRequestSchema.safeParse(payload);
      if (!parsed.success || parsed.data.fromDate > parsed.data.toDate) {
        setExportError(t('invalidDateRange'));
        return;
      }
      setExportError(null);
      setExportSuccess(null);
      try {
        const res = await AdminDataExportApi.createExportRequest(parsed.data, getOrCreateIntentKey());
        intentKeyRef.current = null;
        if (res.data.fileContent && res.data.filename) {
          triggerDownload(res.data.fileContent, res.data.filename, res.data.mimeType ?? 'text/csv;charset=utf-8;');
        } else if (res.data.downloadUrl && isSafeExportDownloadUrl(res.data.downloadUrl)) {
          window.open(res.data.downloadUrl, '_blank', 'noopener,noreferrer');
        }
        setExportSuccess(
          res.data.status === 'QUEUED' || res.data.status === 'PROCESSING'
            ? t('exportQueuedNotice', { requestId: res.data.requestId })
            : t('exportSuccessNotice', { dataType: parsed.data.dataType, format: parsed.data.format, gym: parsed.data.targetGym }),
        );
      } catch (error) {
        setExportError(error instanceof AdminDataExportRequestsApiResponseError ? error.message : t('exportFailedFallback'));
      }
    },
    [getOrCreateIntentKey, t],
  );

  const handleCustomExport = useCallback(async () => {
    setIsExporting(true);
    await executeExport({ dataType: selectedDataType, format: selectedFormat, targetGym: selectedGym, fromDate, toDate });
    setIsExporting(false);
  }, [executeExport, fromDate, selectedDataType, selectedFormat, selectedGym, toDate]);

  const handlePresetExport = useCallback(
    async (presetId: string) => {
      const preset = ADMIN_DATA_EXPORT_PRESET_DATASETS.find((item) => item.id === presetId);
      if (!preset) return;
      setDownloadingPreset(presetId);
      await executeExport({ dataType: preset.dataType, format: 'CSV', targetGym: 'All Gyms', fromDate: defaults.from, toDate: defaults.to, presetId });
      setDownloadingPreset(null);
    },
    [defaults.from, defaults.to, executeExport],
  );

  return {
    selectedDataType, setSelectedDataType, selectedFormat, setSelectedFormat, selectedGym, setSelectedGym,
    fromDate, setFromDate, toDate, setToDate, isDateRangeValid, isExporting, downloadingPreset,
    exportSuccess, exportError, handleClear: clearForm, handleCustomExport, handlePresetExport,
  };
}

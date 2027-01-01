"use client";
// RESPONSIBILITY: Owns form state, date validation, intent-scoped Idempotency-Key lifecycle, safe error redaction, and live export submission for Admin Data Export.
// DATA FLOW: user controls -> useAdminDataExportRequestsLogic -> AdminDataExportApi -> backend response / safe localized error state.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format, subDays } from 'date-fns';
import { useTranslations } from 'next-intl';
import {
  ADMIN_DATA_EXPORT_PRESET_DATASETS,
  type AdminDataExportDataType,
  type AdminDataExportFormat,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/constants/AdminDataExportRequestsConstants';
import { AdminDataExportApi } from '@/app/frontend_admin/admin_data_export/data_export_requests/api/admin_data_export_requests_api';
import {
  adminDataExportRequestSchema,
  isValidExportDateRange,
  type AdminDataExportBranch,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/schemas/AdminDataExportRequestsSchemas';
import { isSafeExportDownloadUrl, triggerDownload } from '@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportDownloadUtils';
import { resolveAdminDataExportSafeErrorMessage } from '@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportRequestsSafeError';

function createDefaultDates() {
  const today = new Date();
  return {
    from: format(subDays(today, 30), 'yyyy-MM-dd'),
    to: format(today, 'yyyy-MM-dd'),
  };
}

/** Coordinates Admin Data Export state and dispatches live export requests via @/lib/api without local fake payloads. */
export function useAdminDataExportRequestsLogic() {
  const t = useTranslations('data-export');
  const defaults = useMemo(() => createDefaultDates(), []);

  const [selectedDataType, setSelectedDataType] = useState<AdminDataExportDataType>('Members');
  const [selectedFormat, setSelectedFormat] = useState<AdminDataExportFormat>('CSV');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [branches, setBranches] = useState<AdminDataExportBranch[]>([]);
  const [branchesLoading, setBranchesLoading] = useState<boolean>(true);
  const [fromDate, setFromDate] = useState(defaults.from);
  const [toDate, setToDate] = useState(defaults.to);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadingPreset, setDownloadingPreset] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const intentRef = useRef<{ signature: string; key: string } | null>(null);
  const inFlightRef = useRef(false);

  const isDateRangeValid = isValidExportDateRange(fromDate, toDate);
  const isBusy = isExporting || downloadingPreset !== null;

  useEffect(() => {
    let active = true;
    const loadBranches = async () => {
      setBranchesLoading(true);
      try {
        const res = await AdminDataExportApi.listBranches();
        if (active && Array.isArray(res.data)) {
          setBranches(res.data);
        }
      } catch {
        // Leave All Gyms available even if branch list fails temporarily.
        if (active) setBranches([]);
      } finally {
        if (active) setBranchesLoading(false);
      }
    };
    void loadBranches();
    return () => {
      active = false;
    };
  }, []);

  const selectedGym = useMemo(() => {
    if (!selectedBranchId) return 'All Gyms';
    return branches.find((b) => b.id === selectedBranchId)?.name ?? 'All Gyms';
  }, [branches, selectedBranchId]);

  const getOrCreateIntentKey = useCallback((signature: string) => {
    if (!intentRef.current || intentRef.current.signature !== signature) {
      intentRef.current = { signature, key: globalThis.crypto.randomUUID() };
    }
    return intentRef.current.key;
  }, []);

  const clearForm = useCallback(() => {
    setSelectedDataType('Members');
    setSelectedFormat('CSV');
    setSelectedBranchId('');
    setFromDate(defaults.from);
    setToDate(defaults.to);
    setExportSuccess(null);
    setExportError(null);
    intentRef.current = null;
  }, [defaults.from, defaults.to]);

  const executeExport = useCallback(
    async (payload: {
      dataType: AdminDataExportDataType; format: AdminDataExportFormat; targetGym: string;
      branchId?: string; fromDate: string; toDate: string; presetId?: string;
    }): Promise<boolean> => {
      const parsed = adminDataExportRequestSchema.safeParse(payload);
      if (!parsed.success || parsed.data.fromDate > parsed.data.toDate) {
        setExportError(t('AdminDataExportPage.invalidDateRange'));
        return false;
      }
      if (inFlightRef.current) return false;
      inFlightRef.current = true;
      setExportError(null);
      setExportSuccess(null);
      try {
        const signature = JSON.stringify(parsed.data);
        const res = await AdminDataExportApi.createExportRequest(parsed.data, getOrCreateIntentKey(signature));
        intentRef.current = null;
        if (res.data.fileContent && res.data.filename) {
          triggerDownload(res.data.fileContent, res.data.filename, res.data.mimeType ?? 'text/csv;charset=utf-8;');
        } else if (res.data.downloadUrl && isSafeExportDownloadUrl(res.data.downloadUrl)) {
          window.open(res.data.downloadUrl, '_blank', 'noopener,noreferrer');
        }
        setExportSuccess(
          res.data.status === 'QUEUED' || res.data.status === 'PROCESSING'
            ? t('AdminDataExportPage.exportQueuedNotice', { requestId: res.data.requestId })
            : t('AdminDataExportPage.exportSuccessNotice', { dataType: parsed.data.dataType, format: parsed.data.format, gym: parsed.data.targetGym }),
        );
        return true;
      } catch (error) {
        setExportError(resolveAdminDataExportSafeErrorMessage(error, t('AdminDataExportPage.exportFailedFallback')));
        return false;
      } finally {
        inFlightRef.current = false;
      }
    },
    [getOrCreateIntentKey, t],
  );

  const handleCustomExport = useCallback(async () => {
    setIsExporting(true);
    try {
      const targetBranch = branches.find((b) => b.id === selectedBranchId);
      return await executeExport({
        dataType: selectedDataType,
        format: selectedFormat,
        targetGym: targetBranch ? targetBranch.name : 'All Gyms',
        ...(targetBranch ? { branchId: targetBranch.id } : {}),
        fromDate,
        toDate,
      });
    } finally {
      setIsExporting(false);
    }
  }, [branches, executeExport, fromDate, selectedBranchId, selectedDataType, selectedFormat, toDate]);

  const handlePresetExport = useCallback(
    async (presetId: string) => {
      const preset = ADMIN_DATA_EXPORT_PRESET_DATASETS.find((item) => item.id === presetId);
      if (!preset) return;
      setDownloadingPreset(presetId);
      try {
        await executeExport({ dataType: preset.dataType, format: 'CSV', targetGym: 'All Gyms', fromDate: defaults.from, toDate: defaults.to, presetId });
      } finally {
        setDownloadingPreset(null);
      }
    },
    [defaults.from, defaults.to, executeExport],
  );

  return {
    selectedDataType, setSelectedDataType, selectedFormat, setSelectedFormat,
    selectedGym, selectedBranchId, setSelectedBranchId, branches, branchesLoading,
    fromDate, setFromDate, toDate, setToDate, isDateRangeValid, isExporting, isBusy, downloadingPreset,
    exportSuccess, exportError, handleClear: clearForm, handleCustomExport, handlePresetExport,
  };
}

'use client';

// RESPONSIBILITY: Orchestrates the async Superadmin tenant-data export request and WebSocket completion feedback.
// DATA FLOW: superadminProfileDataExportApi → useSuperadminAccountProfileOverviewDataExportMutation → DataExportCard & Sonner toast.

import { useCallback, useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { superadminProfileDataExportApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview_data_export.api';
import { SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.query_keys';
import { SUPERADMIN_ACCOUNT_PROFILE_DATA_EXPORT_COMPLETION_STATES } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/constants/superadmin_account_profile_overview.constants';
import { useSuperadminAccountProfileOverviewSocketEvent } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewSocketEvent';
import { createSuperadminAccountProfileOverviewFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';

/**
 * @description Triggers asynchronous Superadmin full-data export and tracks socket completion events.
 * @dependencies Uses superadminProfileDataExportApi, useSuperadminAccountProfileOverviewSocketEvent, and Sonner toast.
 * @edge-case Reuses one UUIDv4 idempotency key across retries of the same failed intent and clears it on success.
 */
export function useSuperadminAccountProfileOverviewDataExportMutation() {
  const t = useTranslations('superadmin_account_profile_overview');
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);
  const [completionState, setCompletionState] =
    useState<(typeof SUPERADMIN_ACCOUNT_PROFILE_DATA_EXPORT_COMPLETION_STATES)[number]>('idle');
  const activeExportRef = useRef(false);

  const mutation = useMutation({
    mutationFn: async (idempotencyKey: string) => {
      const response = await superadminProfileDataExportApi.requestFullDataExport(idempotencyKey);
      if (!response.success) {
        throw createSuperadminAccountProfileOverviewFormApiError(response, t('ui.action_failed_retry'));
      }
      return response;
    },
    onSuccess: (response) => {
      void queryClient.invalidateQueries({ queryKey: SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.all });
      idempotencyKeyRef.current = null;
      activeExportRef.current = true;
      setCompletionState('started');
      toast.success(response.message, { id: 'superadmin-profile-data-export-success' });
    },
    onError: (error: unknown) => {
      if (error instanceof Error && error.name === 'SuperadminAccountProfileOverviewFormApiError') {
        toast.error(error.message, { id: 'superadmin-profile-data-export-error' });
        return;
      }
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false ? t('errors.network') : t('errors.unexpected');
      toast.error(fallback, { id: 'superadmin-profile-data-export-error' });
    },
  });

  const handleExportCompleted = useCallback(() => {
    if (!activeExportRef.current) return;
    activeExportRef.current = false;
    setCompletionState('completed');
    toast.success(t('ui.export_completed_success'), { id: 'superadmin-profile-data-export-completed' });
  }, [t]);

  useSuperadminAccountProfileOverviewSocketEvent('export.completed', handleExportCompleted);

  const requestExport = async (): Promise<void> => {
    setCompletionState('idle');
    activeExportRef.current = false;
    idempotencyKeyRef.current ??= crypto.randomUUID();
    try {
      await mutation.mutateAsync(idempotencyKeyRef.current);
    } catch {
      // onError owns user feedback; keep idempotencyKeyRef so retry repeats the same intent.
    }
  };

  return {
    requestExport,
    isRequesting: mutation.isPending,
    completionState,
  };
}

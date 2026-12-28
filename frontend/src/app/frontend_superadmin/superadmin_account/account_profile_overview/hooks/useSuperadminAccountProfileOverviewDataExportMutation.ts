'use client';

// RESPONSIBILITY: Orchestrates the async Superadmin tenant-data export request and WebSocket completion feedback.
// DATA FLOW: superadminProfileDataExportApi → useSuperadminAccountProfileOverviewDataExportMutation → DataExportCard & Sonner toast.

import { useCallback, useRef, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.query_keys';
import { superadminProfileDataExportApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview_data_export.api';
import { SUPERADMIN_ACCOUNT_PROFILE_DATA_EXPORT_COMPLETION_STATES } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/constants/superadmin_account_profile_overview.constants';
import { useSuperadminAccountProfileOverviewSocketEvent } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewSocketEvent';
import {
  createSuperadminAccountProfileOverviewFormApiError,
  getSafeSuperadminAccountProfileOverviewErrorMessage,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';
import { usePermissions } from '@/lib/usePermissions';
import { toast } from '@/lib/toast';

/**
 * @description Triggers asynchronous Superadmin full-data export and tracks socket completion events.
 * @dependencies Uses superadminProfileDataExportApi, usePermissions, useSuperadminAccountProfileOverviewSocketEvent, and Sonner toast.
 * @edge-case Reuses one UUIDv4 idempotency key across retries of the same failed intent, guards against duplicate pending submits, and clears key on success.
 */
export function useSuperadminAccountProfileOverviewDataExportMutation() {
  const t = useTranslations('superadmin_account_profile_overview');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scopedKey = SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.scoped({
    tenantId: user?.tenantId,
    userId: user?.id,
  });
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
      void queryClient.invalidateQueries({ queryKey: scopedKey });
      idempotencyKeyRef.current = null;
      activeExportRef.current = true;
      setCompletionState('started');
      toast.success(response.message.trim() || t('ui.export_started_success'), {
        id: 'superadmin-profile-data-export-success',
      });
    },
    onError: (error: unknown) => {
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false ? t('errors.network') : t('errors.unexpected');
      toast.error(getSafeSuperadminAccountProfileOverviewErrorMessage(error, fallback), {
        id: 'superadmin-profile-data-export-error',
      });
    },
  });

  const handleExportCompleted = useCallback(() => {
    if (!activeExportRef.current) return;
    activeExportRef.current = false;
    setCompletionState('completed');
    toast.success(t('ui.export_completed_success'), { id: 'superadmin-profile-data-export-completed' });
  }, [t]);

  useSuperadminAccountProfileOverviewSocketEvent('EXPORT.DATA.COMPLETED', handleExportCompleted);

  const requestExport = async (): Promise<void> => {
    if (mutation.isPending) return;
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

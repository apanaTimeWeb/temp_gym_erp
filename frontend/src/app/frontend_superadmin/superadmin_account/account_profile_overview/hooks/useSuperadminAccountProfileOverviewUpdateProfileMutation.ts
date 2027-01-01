'use client';

// RESPONSIBILITY: Owns the Superadmin personal-profile update mutation, authoritative cache reconciliation, and layered feedback.
// DATA FLOW: superadminProfileApi.updateProfile → useSuperadminAccountProfileOverviewUpdateProfileMutation → Query cache & Sonner toast.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api';
import { toast } from '@/lib/toast';
import { SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.query_keys';
import {
  createSuperadminAccountProfileOverviewFormApiError,
  getSafeSuperadminAccountProfileOverviewErrorMessage,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';
import { usePermissions } from '@/lib/usePermissions';

import type { UpdateSuperadminAccountProfilePayload } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

/**
 * @description Updates the authenticated Superadmin profile, preserves structured 400 validation errors, and reconciles the scoped profile cache.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS, usePermissions, FormApiError helper, and Sonner toast with stable IDs.
 * @edge-case Preserves safe domain validationErrors and messages on failure; uses localized fallback for network/5xx/runtime errors.
 */
export function useSuperadminAccountProfileOverviewUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_account_profile_overview');
  const { user } = usePermissions();
  const scopedKey = SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.scoped({
    tenantId: user?.tenantId,
    userId: user?.id,
  });

  return useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: UpdateSuperadminAccountProfilePayload;
      idempotencyKey: string;
    }) => {
      const response = await superadminProfileApi.updateProfile(payload, idempotencyKey);
      if (!response.success) {
        throw createSuperadminAccountProfileOverviewFormApiError(response, t('ui.profile_update_failed'));
      }
      return response;
    },
    onSuccess: async (response) => {
      queryClient.setQueryData(scopedKey, response);
      await queryClient.invalidateQueries({ queryKey: scopedKey });
      toast.success(response.message.trim() || t('state.success'), { id: 'superadmin-profile-update-success' });
    },
    onError: (error: unknown) => {
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? t('errors.network')
          : t('ui.profile_update_failed');
      toast.error(getSafeSuperadminAccountProfileOverviewErrorMessage(error, fallback), {
        id: 'superadmin-profile-update-error',
      });
    },
  });
}

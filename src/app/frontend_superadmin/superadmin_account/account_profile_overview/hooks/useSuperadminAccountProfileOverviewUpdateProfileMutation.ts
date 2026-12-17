'use client';

// RESPONSIBILITY: Owns the Superadmin personal-profile update mutation, authoritative cache reconciliation, and layered feedback.
// DATA FLOW: superadminProfileApi.updateProfile → useSuperadminAccountProfileOverviewUpdateProfileMutation → Query cache & Sonner toast.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.api';
import { SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview.query_keys';
import { createSuperadminAccountProfileOverviewFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/utils/SuperadminAccountProfileOverviewFormApiErrors';

import type { UpdateSuperadminAccountProfilePayload } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

/**
 * @description Updates the authenticated Superadmin profile, preserves structured 400 validation errors, and reconciles the profile cache.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS, FormApiError helper, and Sonner toast with stable IDs.
 * @edge-case Preserves backend validationErrors and message on failure; uses localized fallback for network/runtime errors.
 */
export function useSuperadminAccountProfileOverviewUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_account_profile_overview');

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
      queryClient.setQueryData(SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.all, response);
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_ACCOUNT_PROFILE_QUERY_KEYS.all });
      toast.success(response.message, { id: 'superadmin-profile-update-success' });
    },
    onError: (error: unknown) => {
      if (error instanceof Error && error.name === 'SuperadminAccountProfileOverviewFormApiError') {
        toast.error(error.message, { id: 'superadmin-profile-update-error' });
        return;
      }
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false ? t('errors.network') : t('errors.unexpected');
      toast.error(fallback, { id: 'superadmin-profile-update-error' });
    },
  });
}

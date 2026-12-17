'use client';

// RESPONSIBILITY: Owns the Superadmin two-factor authentication toggle mutation and authoritative cache reconciliation.
// DATA FLOW: superadminProfileApi.updateTwoFactor → useSuperadminAccountSecurityToggleTwoFactorMutation → Query cache & Sonner toast.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api';
import { SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.query_keys';
import { createSuperadminAccountSecurityFormApiError } from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';

import type { Toggle2FAPayload } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

/**
 * @description Toggles 2FA via the security API and reconciles authoritative server state without optimistic security toggles.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS, FormApiError helper, and Sonner toast.
 * @edge-case Preserves backend validationErrors/message on failure; updates cache with authoritative res.data on success.
 */
export function useSuperadminAccountSecurityToggleTwoFactorMutation() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_account_security');

  return useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: Toggle2FAPayload;
      idempotencyKey: string;
    }) => {
      const response = await superadminProfileApi.updateTwoFactor(payload, idempotencyKey);
      if (!response.success) {
        throw createSuperadminAccountSecurityFormApiError(response, t('ui.two_factor_update_failed'));
      }
      return response;
    },
    onSuccess: async (response) => {
      if (response.data) {
        queryClient.setQueryData(SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.all, response.data);
      }
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.all });
      toast.success(response.message, { id: 'superadmin-security-2fa-success' });
    },
    onError: (error: unknown) => {
      if (error instanceof Error && error.name === 'SuperadminAccountSecurityFormApiError') {
        toast.error(error.message, { id: 'superadmin-security-2fa-error' });
        return;
      }
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false ? t('errors.network') : t('errors.unexpected');
      toast.error(fallback, { id: 'superadmin-security-2fa-error' });
    },
  });
}

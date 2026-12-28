'use client';

// RESPONSIBILITY: Owns the Superadmin two-factor authentication toggle mutation and authoritative cache reconciliation.
// DATA FLOW: superadminProfileApi.updateTwoFactor → useSuperadminAccountSecurityToggleTwoFactorMutation → Query cache & Sonner toast.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { superadminProfileApi } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.api';
import { SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security.query_keys';
import {
  createSuperadminAccountSecurityFormApiError,
  getSafeSuperadminAccountSecurityErrorMessage,
} from '@/app/frontend_superadmin/superadmin_account/account_security/utils/SuperadminAccountSecurityFormApiErrors';
import { toast } from '@/lib/toast';
import { usePermissions } from '@/lib/usePermissions';

import type { Toggle2FAPayload } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

/**
 * @description Toggles 2FA via the security API and reconciles authoritative server state without optimistic security toggles.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS, usePermissions, FormApiError helper, and Sonner toast.
 * @edge-case Preserves safe domain validationErrors/messages; masks 5xx/internal error strings and updates scoped cache with authoritative res.data.
 */
export function useSuperadminAccountSecurityToggleTwoFactorMutation() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_account_security');
  const { user } = usePermissions();
  const scopedKey = SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS.scoped({
    tenantId: user?.tenantId,
    userId: user?.id,
  });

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
        queryClient.setQueryData(scopedKey, response.data);
      }
      await queryClient.invalidateQueries({ queryKey: scopedKey });
      toast.success(response.message.trim() || t('state.success'), { id: 'superadmin-security-2fa-success' });
    },
    onError: (error: unknown) => {
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? t('errors.network')
          : t('ui.two_factor_update_failed');
      toast.error(getSafeSuperadminAccountSecurityErrorMessage(error, fallback), {
        id: 'superadmin-security-2fa-error',
      });
    },
  });
}

'use client';

// RESPONSIBILITY: Owns the Superadmin password-change mutation and layered backend/network feedback.
// DATA FLOW: superadminProfileApi.updatePassword → useSuperadminAccountSecurityUpdatePasswordMutation → Query cache & Sonner toast.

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

import type { UpdateSuperadminPasswordPayload } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

/**
 * @description Submits password updates with UUIDv4 idempotency and preserves structured backend 400 validation errors.
 * @dependencies Uses superadminProfileApi, SUPERADMIN_ACCOUNT_SECURITY_QUERY_KEYS, usePermissions, FormApiError helper, and Sonner toast.
 * @edge-case Never persists password values; masks 5xx/internal error strings with localized fallback messages.
 */
export function useSuperadminAccountSecurityUpdatePasswordMutation() {
  const t = useTranslations('superadmin_account_security');
  const queryClient = useQueryClient();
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
      payload: UpdateSuperadminPasswordPayload;
      idempotencyKey: string;
    }) => {
      const response = await superadminProfileApi.updatePassword(payload, idempotencyKey);
      if (!response.success) {
        throw createSuperadminAccountSecurityFormApiError(response, t('ui.password_update_failed'));
      }
      return response;
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: scopedKey });
      toast.success(response.message.trim() || t('state.success'), { id: 'superadmin-security-password-success' });
    },
    onError: (error: unknown) => {
      const fallback =
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? t('errors.network')
          : t('ui.password_update_failed');
      toast.error(getSafeSuperadminAccountSecurityErrorMessage(error, fallback), {
        id: 'superadmin-security-password-error',
      });
    },
  });
}

// DATA FLOW: User save intent → payload-signature UUIDv4 Idempotency-Key → mutation → authoritative state.
'use client';
import { useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';

import { useManagerBusinessSettingsMutations } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsMutations';
import { useManagerBusinessSettingsQuery } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsQuery';
import { getManagerBusinessSettingsErrorMessage } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';
import { createBusinessSettingsIdempotencyKey } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.idempotency';
import type { ManagerAllSettings } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

/**
 * @description Coordinates settings query, mutation, and signature-scoped UUIDv4 idempotency lifecycle.
 * @edge-case Reuses the same Idempotency-Key only on exact-payload retries; generates a fresh key whenever draft content changes.
 */
export function useManagerBusinessSettingsLogic() {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');
  const query = useManagerBusinessSettingsQuery();
  const settingsMutation = useManagerBusinessSettingsMutations(query.scope);
  const intentRef = useRef<{ signature: string; key: string } | null>(null);

  const saveSettings = useCallback(async (draft: ManagerAllSettings) => {
    const signature = JSON.stringify(draft);
    const existing = intentRef.current;
    const idempotencyKey = existing?.signature === signature
      ? existing.key
      : createBusinessSettingsIdempotencyKey();
    intentRef.current = { signature, key: idempotencyKey };
    const response = await settingsMutation.mutateAsync({ draft, idempotencyKey });
    if (intentRef.current?.key === idempotencyKey) {
      intentRef.current = null;
    }
    return response;
  }, [settingsMutation]);

  return {
    settings: query.data?.data ?? null,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    errorMessage: query.error ? getManagerBusinessSettingsErrorMessage(query.error, t('TEXT_GENERIC_ERROR')) : '',
    saveSettings,
    retry: query.refetch,
    saving: settingsMutation.isPending,
  };
}

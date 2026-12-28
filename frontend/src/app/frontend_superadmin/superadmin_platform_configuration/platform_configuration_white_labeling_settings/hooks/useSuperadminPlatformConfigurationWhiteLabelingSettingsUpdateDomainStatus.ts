'use client';
import { useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { usePermissions } from '@/lib/usePermissions';

import { SuperadminPlatformConfigurationWhiteLabelingApi } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/api/superadmin_platform_configuration_white_labeling_settings.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/api/superadmin_platform_configuration_white_labeling_settings.query_keys';
import {
  resolveSuperadminPlatformConfigurationWhiteLabelingSettingsFeedback,
  sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage,
  SuperadminPlatformConfigurationWhiteLabelingDomainError,
} from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/utils/SuperadminPlatformConfigurationWhiteLabelingSettingsFeedback';

import type { UpdateDomainStatusDto } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings/types/superadmin_platform_configuration_white_labeling_settings.types';

export function useSuperadminPlatformConfigurationWhiteLabelingSettingsUpdateDomainStatus() {
  const t = useTranslations('superadmin_platform_configuration_white_labeling');
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null };
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async ({ id, dto, idempotencyKey }: { id: string; dto: UpdateDomainStatusDto; idempotencyKey: string }) => {
      const response = await SuperadminPlatformConfigurationWhiteLabelingApi.updateDomainStatus(id, dto, idempotencyKey);
      if (!response.success || !response.data) {
        if (!response.success && typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminPlatformConfigurationWhiteLabelingDomainError(
            sanitizeSuperadminPlatformConfigurationWhiteLabelingMessage(
              response.message,
              response.statusCode,
              t('ui.domain_status_update_failed'),
            ),
            response.statusCode,
          );
        }
        throw new Error(t('ui.domain_status_update_failed'));
      }
      return response;
    },
    onSuccess: (response, variables) => {
      void queryClient.invalidateQueries({
        queryKey: SUPERADMIN_PLATFORM_CONFIGURATION_WHITE_LABELING_QUERY_KEYS.scopedAll(scope),
      });
      idempotencyKeysRef.current.delete(`${variables.id}:${variables.dto.status}`);
      toast.success(response.message || t('ui.domain_status_updated_success'), { id: 'superadmin-white-labeling-status-success' });
    },
    onError: (error: unknown) => {
      // Retain this exact intent's key so a user retry does not create a new mutation identity.
      toast.error(resolveSuperadminPlatformConfigurationWhiteLabelingSettingsFeedback(error, t('errors.unexpected')), { id: 'superadmin-white-labeling-status-error' });
    },
  });
  const mutateAsync = (input: { id: string; dto: UpdateDomainStatusDto }) => {
    if (mutation.isPending) return Promise.resolve(null);
    const intentKey = `${input.id}:${input.dto.status}`;
    const idempotencyKey = idempotencyKeysRef.current.get(intentKey) ?? crypto.randomUUID();
    idempotencyKeysRef.current.set(intentKey, idempotencyKey);
    return mutation.mutateAsync({ ...input, idempotencyKey });
  };
  return { ...mutation, mutateAsync };
}

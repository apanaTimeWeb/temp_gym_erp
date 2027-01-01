// DATA FLOW: User intent → this module mutation hook → module API → scoped cache invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerGrievanceResolutionApi } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api';
import { ManagerGrievanceResolutionQueryKeys } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.query_keys';
import { ManagerGrievanceResolutionDomainError } from '@/app/frontend_manager/manager_grievances/grievance_resolution/utils/ManagerGrievanceResolutionDomainError';
import { showManagerGrievanceResolutionErrorToast, showManagerGrievanceResolutionSuccessToast } from '@/app/frontend_manager/manager_grievances/grievance_resolution/utils/ManagerGrievanceResolutionErrorToast';

/** Preserved alias carrying backend field validationErrors alongside safe domain messages. */
export const ManagerGrievanceValidationError = ManagerGrievanceResolutionDomainError;

/**
 * @description Coordinates grievance create and resolve mutations with authoritative API error enforcement and scoped cache invalidation.
 * @dependencies Uses ManagerGrievanceResolutionApi, ManagerGrievanceResolutionQueryKeys, usePermissions(), ManagerGrievanceResolutionDomainError, and sonner toast helpers.
 * @edge-case Throws ManagerGrievanceResolutionDomainError on !response.success so failed requests surface inline/field errors and preserve drafts.
 */
export function useManagerGrievanceResolutionMutations() {
  const t = useTranslations('MANAGER_GRIEVANCE_RESOLUTION');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };

  const createGrievanceTicket = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: Parameters<typeof ManagerGrievanceResolutionApi.createGrievanceTicket>[0]; idempotencyKey: string }) => {
      const response = await ManagerGrievanceResolutionApi.createGrievanceTicket(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerGrievanceResolutionDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.validationErrors,
          response.statusCode,
        );
      }
      return response;
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ManagerGrievanceResolutionQueryKeys.scopedAll(scope) });
      showManagerGrievanceResolutionSuccessToast(response.message, 'manager-grievance-create-success');
    },
    onError: (error: unknown) => {
      showManagerGrievanceResolutionErrorToast(error, 'manager-grievance-create-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const resolveGrievanceTicket = useMutation({
    mutationFn: async ({ id, resolutionNote, idempotencyKey }: { id: string; resolutionNote: string; idempotencyKey: string }) => {
      const response = await ManagerGrievanceResolutionApi.resolveGrievanceTicket(id, resolutionNote, idempotencyKey);
      if (!response.success) {
        throw new ManagerGrievanceResolutionDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.validationErrors,
          response.statusCode,
        );
      }
      return response;
    },
    onSuccess: async (response, variables) => {
      await queryClient.invalidateQueries({ queryKey: ManagerGrievanceResolutionQueryKeys.scopedAll(scope) });
      showManagerGrievanceResolutionSuccessToast(response.message, `manager-grievance-resolve-${variables.id}`);
    },
    onError: (error: unknown) => {
      showManagerGrievanceResolutionErrorToast(error, 'manager-grievance-resolve-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  return { createGrievanceTicket, resolveGrievanceTicket };
}

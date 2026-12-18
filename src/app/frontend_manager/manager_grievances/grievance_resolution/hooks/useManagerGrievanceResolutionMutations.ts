// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { ManagerGrievanceResolutionApi } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api';
import { ManagerGrievanceResolutionQueryKeys } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.query_keys';

/** Carries backend field validationErrors alongside domain error messages for inline RHF mapping. */
export class ManagerGrievanceValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(message: string, validationErrors?: ValidationErrorItem[]) {
    super(message);
    this.name = 'ManagerGrievanceValidationError';
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Coordinates grievance create and resolve mutations with authoritative API error enforcement and cache invalidation.
 * @dependencies Uses ManagerGrievanceResolutionApi, ManagerGrievanceResolutionQueryKeys, ManagerInfrastructureDomainError, and toast helpers.
 * @edge-case Throws ManagerGrievanceValidationError on !response.success so failed requests surface inline/field errors and keep user drafts intact for safe retry.
 */
export function useManagerGrievanceResolutionMutations() {
  const queryClient = useQueryClient();
  const createGrievanceTicket = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: Parameters<typeof ManagerGrievanceResolutionApi.createGrievanceTicket>[0]; idempotencyKey: string }) => {
      const response = await ManagerGrievanceResolutionApi.createGrievanceTicket(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerGrievanceValidationError(response.message || 'Unable to log complaint', response.validationErrors);
      }
      return response;
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ManagerGrievanceResolutionQueryKeys.all });
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-grievance-create-success');
    },
    onError: (error: unknown) => {
      ManagerInfrastructureShowErrorToast(error, 'manager-grievance-create-error');
    },
  });
  const resolveGrievanceTicket = useMutation({
    mutationFn: async ({ id, resolutionNote, idempotencyKey }: { id: string; resolutionNote: string; idempotencyKey: string }) => {
      const response = await ManagerGrievanceResolutionApi.resolveGrievanceTicket(id, resolutionNote, idempotencyKey);
      if (!response.success) {
        throw new ManagerGrievanceValidationError(response.message || 'Unable to resolve complaint', response.validationErrors);
      }
      return response;
    },
    onSuccess: async (response, variables) => {
      await queryClient.invalidateQueries({ queryKey: ManagerGrievanceResolutionQueryKeys.all });
      ManagerInfrastructureShowSuccessToast(response.message, `manager-grievance-resolve-${variables.id}`);
    },
    onError: (error: unknown) => {
      ManagerInfrastructureShowErrorToast(error, 'manager-grievance-resolve-error');
    },
  });
  return { createGrievanceTicket, resolveGrievanceTicket };
}

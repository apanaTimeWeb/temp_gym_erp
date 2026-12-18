// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ValidationErrorItem } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import { ManagerMaintenanceRequestsQueryKeys } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.query_keys';
import type { CreateMaintenanceTicketPayload } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests.types';

/** Domain error carrying optional server field-level validation issues for maintenance mutations. */
export class ManagerMaintenanceRequestsValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(message: string, validationErrors?: ValidationErrorItem[]) {
    super(message);
    this.name = 'ManagerMaintenanceRequestsValidationError';
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Coordinates maintenance create and resolve mutations with authoritative query reconciliation.
 * @dependencies Uses ManagerMaintenanceRequestsApi, ManagerMaintenanceRequestsQueryKeys, ManagerInfrastructureDomainError, and Manager toast helpers.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so errors invoke onError instead of falsely clearing idempotency keys.
 */
export function useManagerMaintenanceRequestsMutations() {
  const queryClient = useQueryClient();

  const createMaintenanceTicket = useMutation({
    mutationFn: async ({ payload, idempotencyKey }: { payload: CreateMaintenanceTicketPayload; idempotencyKey: string }) => {
      const response = await ManagerMaintenanceRequestsApi.createMaintenanceTicket(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerMaintenanceRequestsValidationError(
          response.message || 'Unable to log maintenance issue',
          response.validationErrors,
        );
      }
      return response;
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ManagerMaintenanceRequestsQueryKeys.all });
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-maintenance-create-success');
    },
    onError: (error: unknown) => {
      ManagerInfrastructureShowErrorToast(error, 'manager-maintenance-create-error');
    },
  });

  const resolveMaintenanceTicket = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerMaintenanceRequestsApi.resolveMaintenanceTicket(id, idempotencyKey);
      if (!response.success) {
        throw new ManagerMaintenanceRequestsValidationError(
          response.message || 'Unable to resolve maintenance issue',
          response.validationErrors,
        );
      }
      return response;
    },
    onSuccess: async (response, variables) => {
      await queryClient.invalidateQueries({ queryKey: ManagerMaintenanceRequestsQueryKeys.all });
      ManagerInfrastructureShowSuccessToast(response.message, `manager-maintenance-resolve-${variables.id}`);
    },
    onError: (error: unknown) => {
      ManagerInfrastructureShowErrorToast(error, 'manager-maintenance-resolve-error');
    },
  });

  return { createMaintenanceTicket, resolveMaintenanceTicket };
}

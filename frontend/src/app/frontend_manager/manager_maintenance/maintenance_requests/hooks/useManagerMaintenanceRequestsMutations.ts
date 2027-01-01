// DATA FLOW: User intent → this module mutation hook → module API → scoped query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ValidationErrorItem } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import { ManagerMaintenanceRequestsQueryKeys } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.query_keys';
import type { CreateMaintenanceTicketPayload } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/types/manager_maintenance_requests.types';
import { ManagerMaintenanceRequestsDomainError } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsDomainError';
import {
  showManagerMaintenanceRequestsErrorToast,
  showManagerMaintenanceRequestsSuccessToast,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsErrorToast';

/** Domain error carrying optional server field-level validation issues for maintenance mutations. */
export class ManagerMaintenanceRequestsValidationError extends ManagerMaintenanceRequestsDomainError {
  constructor(
    message: string,
    validationErrors?: ValidationErrorItem[],
    meta?: { statusCode?: number; errorCode?: string },
  ) {
    super(message, {
      validationErrors,
      statusCode: meta?.statusCode,
      errorCode: meta?.errorCode,
    });
    this.name = 'ManagerMaintenanceRequestsValidationError';
  }
}

/**
 * @description Coordinates maintenance create and resolve mutations with tenant-scoped query reconciliation.
 * @dependencies Uses ManagerMaintenanceRequestsApi, ManagerMaintenanceRequestsQueryKeys, usePermissions(), local domain error, and sonner toast helpers.
 * @edge-case Throws ManagerMaintenanceRequestsValidationError on !response.success so callers retain idempotency keys and map 400 validationErrors safely.
 */
export function useManagerMaintenanceRequestsMutations() {
  const t = useTranslations('MANAGER_MAINTENANCE_REQUESTS');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
  const createFallback = t('ERROR_CREATE_FALLBACK');
  const resolveFallback = t('ERROR_RESOLVE_FALLBACK');

  const createMaintenanceTicket = useMutation({
    mutationFn: async ({
      payload,
      idempotencyKey,
    }: {
      payload: CreateMaintenanceTicketPayload;
      idempotencyKey: string;
    }) => {
      const response = await ManagerMaintenanceRequestsApi.createMaintenanceTicket(payload, idempotencyKey);
      if (!response.success) {
        throw new ManagerMaintenanceRequestsValidationError(
          response.message || createFallback,
          response.validationErrors,
          { statusCode: response.statusCode, errorCode: response.errorCode },
        );
      }
      return response;
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ManagerMaintenanceRequestsQueryKeys.scopedAll(scope) });
      showManagerMaintenanceRequestsSuccessToast(response.message, 'manager-maintenance-create-success');
    },
    onError: (error: unknown) => {
      showManagerMaintenanceRequestsErrorToast(error, 'manager-maintenance-create-error', createFallback);
    },
  });

  const resolveMaintenanceTicket = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerMaintenanceRequestsApi.resolveMaintenanceTicket(id, idempotencyKey);
      if (!response.success) {
        throw new ManagerMaintenanceRequestsValidationError(
          response.message || resolveFallback,
          response.validationErrors,
          { statusCode: response.statusCode, errorCode: response.errorCode },
        );
      }
      return response;
    },
    onSuccess: async (response, variables) => {
      await queryClient.invalidateQueries({ queryKey: ManagerMaintenanceRequestsQueryKeys.scopedAll(scope) });
      showManagerMaintenanceRequestsSuccessToast(response.message, `manager-maintenance-resolve-${variables.id}`);
    },
    onError: (error: unknown) => {
      showManagerMaintenanceRequestsErrorToast(error, 'manager-maintenance-resolve-error', resolveFallback);
    },
  });

  return { createMaintenanceTicket, resolveMaintenanceTicket };
}

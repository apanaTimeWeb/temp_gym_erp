// RESPONSIBILITY: HTTP transport client for Manager Profile and Security via approved apiFetch<T> and Zod boundary validation.
import type { ApiResponse, ValidationErrorItem } from '@/lib/api';
import { apiFetch } from '@/lib/api';

import { MANAGER_PROFILE_AND_SECURITY_API } from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import { managerPasswordUpdateResponseSchema, managerProfileDataSchema } from '@/app/frontend_manager/manager_dashboard/profile_and_security/schemas/manager_profile_and_security.schemas';
import type {
  ManagerProfileAndSecurityData,
  UpdateManagerPasswordPayload,
  UpdateManagerProfileAndSecurityPayload,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';
import { ManagerProfileAndSecurityDomainError } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';

export class ManagerProfileAndSecurityValidationError extends ManagerProfileAndSecurityDomainError {
  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage, validationErrors);
    this.name = 'ManagerProfileAndSecurityValidationError';
  }
}

export const ManagerProfileAndSecurityApi = {
  fetchProfile: async (): Promise<ApiResponse<ManagerProfileAndSecurityData>> => {
    const response = await apiFetch<ManagerProfileAndSecurityData>(MANAGER_PROFILE_AND_SECURITY_API.BASE, {
      dataSchema: managerProfileDataSchema,
    });
    if (!response.success || !response.data) {
      throw new ManagerProfileAndSecurityDomainError(response.message || '');
    }
    return response;
  },
  updateProfile: async (
    body: UpdateManagerProfileAndSecurityPayload,
    idempotencyKey: string,
  ): Promise<ApiResponse<ManagerProfileAndSecurityData>> => {
    const response = await apiFetch<ManagerProfileAndSecurityData>(MANAGER_PROFILE_AND_SECURITY_API.BASE, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: managerProfileDataSchema,
    });
    if (!response.success || !response.data) {
      throw new ManagerProfileAndSecurityValidationError(
        response.message || '',
        response.success ? undefined : response.validationErrors,
      );
    }
    return response;
  },
  updatePassword: async (
    body: UpdateManagerPasswordPayload,
    idempotencyKey: string,
  ): Promise<ApiResponse<Record<string, unknown>>> => {
    const response = await apiFetch<Record<string, unknown>>(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: managerPasswordUpdateResponseSchema,
    });
    if (!response.success || !response.data) {
      throw new ManagerProfileAndSecurityValidationError(
        response.message || '',
        response.success ? undefined : response.validationErrors,
      );
    }
    return response;
  },
};

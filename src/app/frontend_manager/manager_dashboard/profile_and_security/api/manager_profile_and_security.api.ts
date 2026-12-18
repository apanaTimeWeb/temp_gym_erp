import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { MANAGER_PROFILE_AND_SECURITY_API } from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import { apiFetch } from '@/lib/api';
import type { ApiResponse, ValidationErrorItem } from '@/lib/api';

import { managerProfileDataSchema, managerPasswordUpdateResponseSchema } from '@/app/frontend_manager/manager_dashboard/profile_and_security/schemas/manager_profile_and_security.schemas';
import type { ManagerProfileAndSecurityData, UpdateManagerProfileAndSecurityPayload, UpdateManagerPasswordPayload } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';

export class ManagerProfileAndSecurityValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(safeBackendMessage: string, validationErrors?: ValidationErrorItem[]) {
    super(safeBackendMessage);
    this.validationErrors = validationErrors;
  }
}

/**
 * @description Provides the ManagerProfileAndSecurityApi implementation for the profile module.
 * @dependencies @/lib/api; profile_and_security schemas, url_config, and types.
 * @edge-case Throws ManagerProfileAndSecurityValidationError on !response.success so real backend messages and 400 validationErrors map onto RHF fields.
 */
export const ManagerProfileAndSecurityApi = {
  fetchProfile: async (): Promise<ApiResponse<ManagerProfileAndSecurityData>> => {
    const response = await apiFetch<ManagerProfileAndSecurityData>(MANAGER_PROFILE_AND_SECURITY_API.BASE, { dataSchema: managerProfileDataSchema });
    if (!response.success || !response.data) throw new ManagerInfrastructureDomainError(response.message || 'Unable to load profile');
    return response;
  },
  updateProfile: async (body: UpdateManagerProfileAndSecurityPayload, idempotencyKey: string): Promise<ApiResponse<ManagerProfileAndSecurityData>> => {
    const response = await apiFetch<ManagerProfileAndSecurityData>(MANAGER_PROFILE_AND_SECURITY_API.BASE, { method: 'PATCH', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: managerProfileDataSchema });
    if (!response.success || !response.data) throw new ManagerProfileAndSecurityValidationError(response.message || 'Unable to update profile', response.success ? undefined : response.validationErrors);
    return response;
  },
  updatePassword: async (body: UpdateManagerPasswordPayload, idempotencyKey: string): Promise<ApiResponse<Record<string, unknown>>> => {
    const response = await apiFetch<Record<string, unknown>>(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD, { method: 'PATCH', body: JSON.stringify(body), headers: { 'Idempotency-Key': idempotencyKey }, dataSchema: managerPasswordUpdateResponseSchema });
    if (!response.success || !response.data) throw new ManagerProfileAndSecurityValidationError(response.message || 'Unable to update password', response.success ? undefined : response.validationErrors);
    return response;
  },
};

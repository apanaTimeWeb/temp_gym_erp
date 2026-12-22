// RESPONSIBILITY: HTTP transport client for Manager Business Settings via approved apiFetch<T> and Zod boundary validation.
import type { ApiResponse } from '@/lib/api';
import { apiFetch } from '@/lib/api';

import { MANAGER_BUSINESS_SETTINGS_API } from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';
import { managerAllSettingsSchema } from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import type { ManagerAllSettings } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

/**
 * @description Provides typed fetchSettings and updateSettings transport calls with Idempotency-Key support.
 * @dependencies @/lib/api; local url_config, Zod schemas, and types.
 */
export const ManagerBusinessSettingsApi = {
  fetchSettings: async (): Promise<ApiResponse<ManagerAllSettings>> =>
    apiFetch(MANAGER_BUSINESS_SETTINGS_API.BASE, { dataSchema: managerAllSettingsSchema }),
  updateSettings: async (
    body: Partial<ManagerAllSettings>,
    idempotencyKey: string,
  ): Promise<ApiResponse<ManagerAllSettings>> =>
    apiFetch(MANAGER_BUSINESS_SETTINGS_API.BASE, {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: managerAllSettingsSchema,
    }),
};

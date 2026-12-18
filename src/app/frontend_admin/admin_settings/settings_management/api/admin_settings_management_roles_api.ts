// RESPONSIBILITY: Fetches role permission reference data for Admin Settings through the Settings domain backend endpoint.
// DATA FLOW: feature hook/view → feature API client → apiFetch host transport → typed ApiResponse/data validation → UI/cache

import { adminSettingsManagementApiFetch as apiFetch } from '@/app/frontend_admin/admin_settings/settings_management/utils/AdminSettingsManagementApiResponse';
import { ADMIN_SETTINGS_MANAGEMENT_API } from '@/app/frontend_admin/admin_settings/settings_management/config/admin_settings_management.url_config';
import { AdminSettingsRolePermissionReferenceSchema } from '@/app/frontend_admin/admin_settings/settings_management/schemas/AdminSettingsManagementSchemas';
import type { AdminSettingsGymPermissionOverride, AdminSettingsRolePermission } from '@/app/frontend_admin/admin_settings/settings_management/types/AdminSettingsManagementPermissionTypes';

export const AdminSettingsRolesApi = {
  fetchRolePermissionReference: () =>
    apiFetch<{ roleDefaults: AdminSettingsRolePermission[]; gymOverrides: AdminSettingsGymPermissionOverride[] }>(
      ADMIN_SETTINGS_MANAGEMENT_API.rolePermissions,
      { method: 'GET', dataSchema: AdminSettingsRolePermissionReferenceSchema },
    ),
};

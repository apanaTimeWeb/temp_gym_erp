// RESPONSIBILITY: Owns live HTTP requests for Admin Data Export creation.
// DATA FLOW: useAdminDataExportRequestsLogic -> AdminDataExportApi -> apiFetch transport -> backend API.

import { ADMIN_DATA_EXPORT_API } from '@/app/frontend_admin/admin_data_export/data_export_requests/config/admin_data_export_requests.url_config';
import {
  adminDataExportBranchesSchema,
  adminDataExportResponseSchema,
  type AdminDataExportBranch,
  type AdminDataExportRequestPayload,
  type AdminDataExportResponseData,
} from '@/app/frontend_admin/admin_data_export/data_export_requests/schemas/AdminDataExportRequestsSchemas';
import { adminDataExportRequestsApiFetch as apiFetch } from '@/app/frontend_admin/admin_data_export/data_export_requests/utils/AdminDataExportRequestsApiResponse';

export const AdminDataExportApi = {
  listBranches: () =>
    apiFetch<AdminDataExportBranch[]>(ADMIN_DATA_EXPORT_API.branches, {
      method: 'GET',
      dataSchema: adminDataExportBranchesSchema,
    }),
  createExportRequest: (payload: AdminDataExportRequestPayload, idempotencyKey: string) =>
    apiFetch<AdminDataExportResponseData>(ADMIN_DATA_EXPORT_API.requests, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      dataSchema: adminDataExportResponseSchema,
    }),
};

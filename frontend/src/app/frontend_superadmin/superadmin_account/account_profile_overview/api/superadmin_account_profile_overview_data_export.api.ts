import { superadminProfileOverviewApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview_api_fetch.api';
import { SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/config/superadmin_account_profile_overview.url_config';
import { SuperadminAccountProfileOverviewApiResponseSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_api_response.schema';
import { SuperadminDataExportResponseSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_data_export.schemas';

/**
 * RESPONSIBILITY: Owns the Superadmin full-data export asynchronous request contract.
 */
export const superadminProfileDataExportApi = {
  requestFullDataExport: (idempotencyKey: string) =>
    apiFetch<null>(SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API.EXPORT_DATA, {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      responseSchema: SuperadminAccountProfileOverviewApiResponseSchema(SuperadminDataExportResponseSchema),
    }),
};

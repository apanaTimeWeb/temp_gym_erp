import { superadminProfileOverviewApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/api/superadmin_account_profile_overview_api_fetch.api';
import { SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/config/superadmin_account_profile_overview.url_config';
import { SuperadminAccountProfileDataSchema } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/schemas/superadmin_account_profile_overview_types.schemas';

import type {
  SuperadminAccountProfileData,
  UpdateSuperadminAccountProfilePayload,
} from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';

/**
 * RESPONSIBILITY: Owns Superadmin profile overview HTTP requests through the centralized apiFetch transport.
 */
export const superadminProfileApi = {
  fetchProfile: () =>
    apiFetch<SuperadminAccountProfileData>(SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API.BASE, {
      method: 'GET',
      dataSchema: SuperadminAccountProfileDataSchema,
    }),
  updateProfile: (payload: UpdateSuperadminAccountProfilePayload, idempotencyKey: string) =>
    apiFetch<SuperadminAccountProfileData>(SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API.BASE, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: SuperadminAccountProfileDataSchema,
    }),
};

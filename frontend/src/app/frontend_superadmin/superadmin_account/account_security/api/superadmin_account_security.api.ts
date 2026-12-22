import { superadminAccountSecurityApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_account/account_security/api/superadmin_account_security_api_fetch.api';
import { SUPERADMIN_ACCOUNT_SECURITY_API } from '@/app/frontend_superadmin/superadmin_account/account_security/config/superadmin_account_security.url_config';
import { SuperadminAccountProfilePasswordResponseDataSchema } from '@/app/frontend_superadmin/superadmin_account/account_security/schemas/superadmin_account_security_api.schemas';
import { SuperadminAccountProfileDataSchema } from '@/app/frontend_superadmin/superadmin_account/account_security/schemas/superadmin_account_security_types.schemas';

import type {
  SuperadminAccountProfileData,
  Toggle2FAPayload,
  UpdateSuperadminPasswordPayload,
} from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';

/**
 * RESPONSIBILITY: Owns Superadmin account security HTTP operations (security state read, password change, 2FA toggle) via apiFetch.
 */
export const superadminProfileApi = {
  fetchProfile: () =>
    apiFetch<SuperadminAccountProfileData>(SUPERADMIN_ACCOUNT_SECURITY_API.BASE, {
      method: 'GET',
      dataSchema: SuperadminAccountProfileDataSchema,
    }),
  updatePassword: (payload: UpdateSuperadminPasswordPayload, idempotencyKey: string) =>
    apiFetch<null>(SUPERADMIN_ACCOUNT_SECURITY_API.PASSWORD, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: SuperadminAccountProfilePasswordResponseDataSchema,
    }),
  updateTwoFactor: (payload: Toggle2FAPayload, idempotencyKey: string) =>
    apiFetch<SuperadminAccountProfileData>(SUPERADMIN_ACCOUNT_SECURITY_API.TWO_FACTOR, {
      method: 'PATCH',
      body: JSON.stringify(payload),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: SuperadminAccountProfileDataSchema,
    }),
};

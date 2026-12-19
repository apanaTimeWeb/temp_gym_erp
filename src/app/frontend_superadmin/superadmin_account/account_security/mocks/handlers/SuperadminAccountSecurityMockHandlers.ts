import { http, HttpResponse, delay } from 'msw';

import { SUPERADMIN_ACCOUNT_SECURITY_API } from '@/app/frontend_superadmin/superadmin_account/account_security/config/superadmin_account_security.url_config';
import { MOCK_SUPERADMIN_ACCOUNT_PROFILE } from '@/app/frontend_superadmin/superadmin_account/account_security/mocks/fixtures/SuperadminAccountSecurityMockFixtures';

import type { SuperadminAccountProfileData } from '@/app/frontend_superadmin/superadmin_account/account_security/types/superadmin_account_security.types';
import type { ApiResponse } from '@/lib/api';

const BASE_URL = SUPERADMIN_ACCOUNT_SECURITY_API.BASE;
let mockProfile: SuperadminAccountProfileData = { ...MOCK_SUPERADMIN_ACCOUNT_PROFILE };

export function resetSuperadminAccountProfileMockState(): void {
  mockProfile = { ...MOCK_SUPERADMIN_ACCOUNT_PROFILE };
}

export const superadminProfileHandlers = [
  http.get(BASE_URL, async () => {
    await delay(400);
    return HttpResponse.json<ApiResponse<SuperadminAccountProfileData>>({
      success: true,
      message: 'Success',
      data: mockProfile,
      requestId: crypto.randomUUID(),
    });
  }),
  http.patch(SUPERADMIN_ACCOUNT_SECURITY_API.PASSWORD, async () => {
    await delay(600);
    return HttpResponse.json<ApiResponse<null>>({
      success: true,
      message: 'Password updated successfully',
      data: null,
      requestId: crypto.randomUUID(),
    });
  }),
  http.patch(SUPERADMIN_ACCOUNT_SECURITY_API.TWO_FACTOR, async ({ request }) => {
    await delay(500);
    const body = (await request.json()) as Record<string, unknown>;
    mockProfile = { ...mockProfile, twoFactorEnabled: Boolean(body.enabled) };
    return HttpResponse.json<ApiResponse<SuperadminAccountProfileData>>({
      success: true,
      message: '2FA toggled',
      data: mockProfile,
      requestId: crypto.randomUUID(),
    });
  }),
];

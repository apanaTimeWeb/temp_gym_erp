import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse, delay } from 'msw';

import { SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/config/superadmin_account_profile_overview.url_config';
import { MOCK_SUPERADMIN_ACCOUNT_PROFILE } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/mocks/fixtures/SuperadminAccountProfileOverviewMockFixtures';

import type { SuperadminAccountProfileData } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/types/superadmin_account_profile_overview.types';
import type { ApiResponse } from '@/lib/api';

const BASE_URL = SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API.BASE;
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
  http.patch(BASE_URL, async ({ request }) => {
    await delay(500);
    const body = (await request.json()) as Record<string, unknown>;
    mockProfile = {
      ...mockProfile,
      ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
      ...(typeof body.phone === 'string' ? { phone: body.phone.trim() } : {}),
      ...(typeof body.timezone === 'string' ? { timezone: body.timezone } : {}),
      ...(typeof body.language === 'string' ? { language: body.language } : {}),
    };
    return HttpResponse.json<ApiResponse<SuperadminAccountProfileData>>({
      success: true,
      message: 'Profile updated',
      data: mockProfile,
      requestId: crypto.randomUUID(),
    });
  }),
  http.post(SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_API.EXPORT_DATA, async () => {
    await delay(300);
    return HttpResponse.json<ApiResponse<null>>(
      {
        success: true,
        message: 'Export started. You will receive an email with a secure download link within a few minutes.',
        data: null,
        requestId: crypto.randomUUID(),
      },
      { status: StatusCodes.ACCEPTED },
    );
  }),
];

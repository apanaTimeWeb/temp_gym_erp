import { StatusCodes } from 'http-status-codes';
import { MANAGER_PROFILE_AND_SECURITY_API } from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import { http, HttpResponse } from 'msw';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MOCK_PROFILE } from '@/app/frontend_manager/manager_dashboard/profile_and_security/mocks/fixtures/ManagerProfileAndSecurityMockData';
import type {
  UpdateManagerPasswordPayload,
  UpdateManagerProfileAndSecurityPayload,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';

let profileDb = { ...MOCK_PROFILE };

/**
 * @description Provides the ManagerProfileAndSecurityMockHandlers implementation for the profile module.
 * @dependencies @/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl; ManagerProfileAndSecurityMockData; manager_profile_and_security.url_config; manager_profile_and_security.types
 * @edge-case Preserves loading, empty, error, disabled, retry, and canonical error envelope behavior for profile and password endpoints.
 */
export function resetManagerProfileAndSecurityMockState(): void {
  profileDb = structuredClone(MOCK_PROFILE);
}

export const managerProfileHandlers = [
  http.get(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), () => {
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Profile fetched',
      data: profileDb,
    });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), async ({ request }) => {
    const body = (await request.json()) as Partial<UpdateManagerProfileAndSecurityPayload>;
    if (!body?.name?.trim() || body.name.trim().length < 2) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.BAD_REQUEST,
          errorCode: 'BAD_REQUEST',
          message: 'Full name must be at least 2 characters',
          data: null,
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }

    profileDb = {
      ...profileDb,
      name: body.name.trim(),
      phone: body.phone?.trim() ?? profileDb.phone,
    };

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Profile updated successfully',
      data: profileDb,
    });
  }),

  http.patch(ManagerInfrastructureMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD), async ({ request }) => {
    const body = (await request.json()) as Partial<UpdateManagerPasswordPayload>;
    if (!body?.currentPassword || !body?.newPassword || body.newPassword.length < 8) {
      return HttpResponse.json(
        {
          success: false,
          requestId: crypto.randomUUID(),
          statusCode: StatusCodes.BAD_REQUEST,
          errorCode: 'BAD_REQUEST',
          message: 'Valid current and new passwords are required',
          data: null,
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      message: 'Password updated successfully',
      data: { updated: true },
    });
  }),
];

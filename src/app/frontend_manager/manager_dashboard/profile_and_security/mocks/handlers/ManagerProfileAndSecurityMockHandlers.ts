// RESPONSIBILITY: Module-isolated MSW handlers for profile_and_security with ApiResponse symmetry, StatusCodes, and Idempotency-Key checks.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_PROFILE_AND_SECURITY_API } from '@/app/frontend_manager/manager_dashboard/profile_and_security/config/manager_profile_and_security.url_config';
import { MOCK_PROFILE } from '@/app/frontend_manager/manager_dashboard/profile_and_security/mocks/fixtures/ManagerProfileAndSecurityMockData';
import type {
  UpdateManagerPasswordPayload,
  UpdateManagerProfileAndSecurityPayload,
} from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';

let profileDb = structuredClone(MOCK_PROFILE);

function buildProfileMockApiUrl(path: string): string {
  return `*${path}`;
}

function missingIdempotencyKeyResponse() {
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode: 'IDEMPOTENCY_KEY_REQUIRED',
      message: 'Idempotency-Key header is required',
      data: null,
    },
    { status: StatusCodes.BAD_REQUEST },
  );
}

/** Resets the in-memory mock profile database for isolated tests. */
export function resetManagerProfileAndSecurityMockState(): void {
  profileDb = structuredClone(MOCK_PROFILE);
}

export const managerProfileHandlers = [
  http.get(buildProfileMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.OK,
      message: 'Profile fetched',
      data: profileDb,
    }),
  ),

  http.patch(buildProfileMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) return missingIdempotencyKeyResponse();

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
      avatarInitial: body.name.trim().charAt(0).toUpperCase(),
    };

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.OK,
      message: 'Profile updated successfully',
      data: profileDb,
    });
  }),

  http.patch(buildProfileMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) return missingIdempotencyKeyResponse();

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
      statusCode: StatusCodes.OK,
      message: 'Password updated successfully',
      data: { updated: true },
    });
  }),
];

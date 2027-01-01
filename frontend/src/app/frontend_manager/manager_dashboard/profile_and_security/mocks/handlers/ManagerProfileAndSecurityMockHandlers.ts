// RESPONSIBILITY: Module-isolated MSW handlers for profile_and_security with ApiResponse symmetry, validation, StatusCodes, and Idempotency-Key checks.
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

function badRequest(errorCode: string, message: string) {
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode,
      message,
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
      data: structuredClone(profileDb),
    }),
  ),

  http.patch(buildProfileMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.BASE), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) {
      return badRequest('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required');
    }

    let body: Partial<UpdateManagerProfileAndSecurityPayload>;
    try {
      body = (await request.json()) as Partial<UpdateManagerProfileAndSecurityPayload>;
    } catch {
      return badRequest('VALIDATION_ERROR', 'Request body must be valid JSON.');
    }

    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    if (name.length < 2 || name.length > 120) {
      return badRequest('PROFILE.ACCOUNT.INVALID_NAME', 'Full name must be between 2 and 120 characters.');
    }
    const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
    const digits = phone.replace(/\D/g, '').length;
    if (body?.phone !== undefined && (digits < 7 || phone.length > 32)) {
      return badRequest('PROFILE.ACCOUNT.INVALID_PHONE', 'Phone number must be between 7 and 32 characters.');
    }

    profileDb = {
      ...profileDb,
      name,
      phone: phone || profileDb.phone,
      avatarInitial: name.charAt(0).toUpperCase(),
    };

    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.OK,
      message: 'Profile updated successfully',
      data: structuredClone(profileDb),
    });
  }),

  http.patch(buildProfileMockApiUrl(MANAGER_PROFILE_AND_SECURITY_API.PASSWORD), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) {
      return badRequest('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required');
    }

    let body: Partial<UpdateManagerPasswordPayload>;
    try {
      body = (await request.json()) as Partial<UpdateManagerPasswordPayload>;
    } catch {
      return badRequest('VALIDATION_ERROR', 'Request body must be valid JSON.');
    }

    const currentPassword = typeof body?.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body?.confirmPassword === 'string' ? body.confirmPassword : '';
    if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
      return badRequest('BAD_REQUEST', 'Valid current and new passwords are required');
    }
    if (confirmPassword && confirmPassword !== newPassword) {
      return badRequest('PROFILE.PASSWORD.MISMATCH', 'New password and confirmation do not match.');
    }
    if (newPassword === currentPassword) {
      return badRequest('PROFILE.PASSWORD.UNCHANGED', 'New password must be different from the current password.');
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

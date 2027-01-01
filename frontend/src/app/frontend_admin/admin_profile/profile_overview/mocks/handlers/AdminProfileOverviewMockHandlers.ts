// RESPONSIBILITY: Owns MSW handlers for the Admin profile feature.
// DATA FLOW: profile API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { http, HttpResponse } from 'msw';
import { StatusCodes } from 'http-status-codes';
import { ADMIN_PROFILE_OVERVIEW_API } from '@/app/frontend_admin/admin_profile/profile_overview/config/admin_profile_overview.url_config';
import { updateAdminProfilePayloadSchema, updateAdminPasswordPayloadSchema } from '@/app/frontend_admin/admin_profile/profile_overview/schemas/AdminProfileOverviewSchemas';
import { MOCK_ADMIN_PROFILE } from '@/app/frontend_admin/admin_profile/profile_overview/mocks/fixtures/AdminProfileOverviewMockFixtures';
import type { AdminProfileData } from '@/app/frontend_admin/admin_profile/profile_overview/types/AdminProfileOverviewTypes';

/**
 * parseRequestBody is the primary function implementation owned by this Admin module.
 * @remarks Keep this declaration isolated from unrelated business modules and preserve its documented contract.
 */
async function parseRequestBody(request: Request): Promise<unknown> {
  try { return await request.clone().json(); } catch { return undefined; }
}

const invalid = () => HttpResponse.json(
  { success: false, message: 'Invalid profile request', errorCode: 'ADMIN_API_400', statusCode: StatusCodes.BAD_REQUEST, requestId: globalThis.crypto.randomUUID() },
  { status: StatusCodes.BAD_REQUEST },
);
const ok = <T>(data: T, message = 'Success') =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });

let profileState: AdminProfileData = structuredClone(MOCK_ADMIN_PROFILE);

export const adminProfileMockHandlers = [
  http.get(`*${ADMIN_PROFILE_OVERVIEW_API.fetchProfile}`, () => ok(profileState)),
  http.post(`*${ADMIN_PROFILE_OVERVIEW_API.updateProfile}`, async ({ request }) => {
    const raw = await parseRequestBody(request);
    const result = updateAdminProfilePayloadSchema.strict().safeParse(raw);
    if (!result.success) return invalid();
    profileState = { ...profileState, ...result.data };
    return ok(profileState, 'Profile updated');
  }),
  http.post(`*${ADMIN_PROFILE_OVERVIEW_API.updatePassword}`, async ({ request }) => {
    const parsed = updateAdminPasswordPayloadSchema.strict().safeParse(await parseRequestBody(request));
    if (!parsed.success) return invalid();
    return ok(null, 'Password updated');
  }),
];

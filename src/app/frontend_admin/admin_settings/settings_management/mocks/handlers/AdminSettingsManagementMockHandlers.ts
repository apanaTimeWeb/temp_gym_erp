// RESPONSIBILITY: Owns MSW handlers for the Admin settings feature.
// DATA FLOW: settings API client → module-owned MSW handler → module-owned fixture → TanStack Query/UI.

import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { ADMIN_SETTINGS_MANAGEMENT_API } from '@/app/frontend_admin/admin_settings/settings_management/config/admin_settings_management.url_config';
import { MOCK_ADMIN_SETTINGS, MOCK_ADMIN_SETTINGS_ROLE_PERMISSIONS } from '@/app/frontend_admin/admin_settings/settings_management/mocks/fixtures/AdminSettingsManagementMockFixtures';
import type { AdminSettingsJsonObject } from '@/app/frontend_admin/admin_settings/settings_management/types/AdminSettingsManagementMockHandlerTypes';
import { AdminSettingsUpdateSchema } from '@/app/frontend_admin/admin_settings/settings_management/schemas/AdminSettingsManagementSchemas';

let settingsState = structuredClone(MOCK_ADMIN_SETTINGS);

async function parseRequestBody(request: Request): Promise<unknown> {
  try { return await request.clone().json(); } catch { return undefined; }
}

function asRecord(value: unknown): AdminSettingsJsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as AdminSettingsJsonObject : {};
}

const ok = <T>(data: T, message = 'Success') =>
  HttpResponse.json({ success: true, message, data, requestId: globalThis.crypto.randomUUID() });

export const adminSettingsMockHandlers = [
  http.get(`*${ADMIN_SETTINGS_MANAGEMENT_API.rolePermissions}`, () =>
    HttpResponse.json({
      success: true,
      message: 'Success',
      data: { roleDefaults: MOCK_ADMIN_SETTINGS_ROLE_PERMISSIONS, gymOverrides: [] },
      requestId: globalThis.crypto.randomUUID(),
    }),
  ),
  http.get(`*${ADMIN_SETTINGS_MANAGEMENT_API.fetchSettings}`, () => ok(settingsState)),
  http.post(`*${ADMIN_SETTINGS_MANAGEMENT_API.updateSettings}`, async ({ request }) => {
    const body = await parseRequestBody(request);
    if (body === undefined || !body || typeof body !== 'object' || Array.isArray(body)) {
      return HttpResponse.json(
        { errorCode: 'ADMIN_API_400', statusCode: StatusCodes.BAD_REQUEST, requestId: globalThis.crypto.randomUUID(), success: false, message: 'A valid settings object is required', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const parsed = AdminSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return HttpResponse.json(
        { errorCode: 'ADMIN_API_400', statusCode: StatusCodes.BAD_REQUEST, requestId: globalThis.crypto.randomUUID(), success: false, message: 'Settings payload failed validation', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const incoming = asRecord(parsed.data);
    const next = { ...settingsState };
    for (const section of ['profile', 'notifications', 'integration', 'gst', 'payment', 'general']) {
      const value = incoming[section];
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        (next as Record<string, Record<string, unknown>>)[section] = {
          ...(next as Record<string, Record<string, unknown>>)[section],
          ...(value as Record<string, unknown>),
        };
      }
    }
    settingsState = next;
    return ok(settingsState, 'Settings updated');
  }),
];

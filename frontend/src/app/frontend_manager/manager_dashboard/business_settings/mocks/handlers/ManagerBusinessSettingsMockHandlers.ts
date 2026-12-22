// RESPONSIBILITY: Module-isolated MSW handlers for business_settings with ApiResponse symmetry and Idempotency-Key enforcement.
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';

import { MANAGER_BUSINESS_SETTINGS_API } from '@/app/frontend_manager/manager_dashboard/business_settings/config/manager_business_settings.url_config';
import { MOCK_MANAGER_BUSINESS_SETTINGS } from '@/app/frontend_manager/manager_dashboard/business_settings/mocks/fixtures/ManagerBusinessSettingsMockData';
import { managerAllSettingsSchema } from '@/app/frontend_manager/manager_dashboard/business_settings/schemas/manager_business_settings.schemas';
import type { ManagerAllSettings } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';

let settingsDb: ManagerAllSettings = structuredClone(MOCK_MANAGER_BUSINESS_SETTINGS);

function buildBusinessSettingsMockApiUrl(path: string): string {
  return `*${path}`;
}

/**
 * @description Resets the in-memory mock database for isolated business_settings tests.
 */
export function resetManagerBusinessSettingsMockState(): void {
  settingsDb = structuredClone(MOCK_MANAGER_BUSINESS_SETTINGS);
}

export const managerSettingsHandlers = [
  http.get(buildBusinessSettingsMockApiUrl(MANAGER_BUSINESS_SETTINGS_API.BASE), () =>
    HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.OK,
      message: 'Settings fetched',
      data: settingsDb,
    }),
  ),
  http.patch(buildBusinessSettingsMockApiUrl(MANAGER_BUSINESS_SETTINGS_API.BASE), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) {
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
    const raw: unknown = await request.json();
    const parsed = managerAllSettingsSchema.partial().parse(raw);
    settingsDb = managerAllSettingsSchema.parse({ ...settingsDb, ...parsed });
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.OK,
      message: 'Settings updated successfully',
      data: settingsDb,
    });
  }),
];

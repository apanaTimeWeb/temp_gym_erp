// RESPONSIBILITY: Module-isolated MSW handlers for business_settings with ApiResponse symmetry, payload validation, and Idempotency-Key enforcement.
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

function isValidIanaTimezone(value: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function isSafeOptionalHttpUrl(value: string | undefined): boolean {
  if (value === undefined || !value.trim()) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function badRequest(
  errorCode: string,
  message: string,
  validationErrors?: Array<{ field: string; message: string }>,
) {
  return HttpResponse.json(
    {
      success: false,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode,
      message,
      data: null,
      ...(validationErrors ? { validationErrors } : {}),
    },
    { status: StatusCodes.BAD_REQUEST },
  );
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
      data: structuredClone(settingsDb),
    }),
  ),
  http.patch(buildBusinessSettingsMockApiUrl(MANAGER_BUSINESS_SETTINGS_API.BASE), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey || !idempotencyKey.trim()) {
      return badRequest('IDEMPOTENCY_KEY_REQUIRED', 'Idempotency-Key header is required');
    }

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return badRequest('VALIDATION_ERROR', 'Request body must be valid JSON.');
    }

    const parsed = managerAllSettingsSchema.partial().safeParse(raw);
    if (!parsed.success) {
      return badRequest(
        'VALIDATION_ERROR',
        'Validation failed on business settings payload.',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        })),
      );
    }

    if (Object.keys(parsed.data).length === 0) {
      return badRequest('SETTINGS.MANAGER.EMPTY_UPDATE', 'At least one settings section must be provided.');
    }
    if (parsed.data.preferences && !isValidIanaTimezone(parsed.data.preferences.timezone)) {
      return badRequest('SETTINGS.MANAGER.INVALID_TIMEZONE', 'Provided timezone is not a valid IANA timezone identifier.');
    }
    if (
      parsed.data.gymProfile &&
      (!isSafeOptionalHttpUrl(parsed.data.gymProfile.website) || !isSafeOptionalHttpUrl(parsed.data.gymProfile.logoUrl))
    ) {
      return badRequest('SETTINGS.MANAGER.INVALID_URL', 'URL fields must be empty or start with http:// or https://.');
    }

    const next = managerAllSettingsSchema.safeParse({ ...settingsDb, ...parsed.data });
    if (!next.success) {
      return badRequest('VALIDATION_ERROR', 'Validation failed on merged business settings.');
    }
    settingsDb = next.data;
    return HttpResponse.json({
      success: true,
      requestId: crypto.randomUUID(),
      statusCode: StatusCodes.OK,
      message: 'Settings updated successfully',
      data: structuredClone(settingsDb),
    });
  }),
];

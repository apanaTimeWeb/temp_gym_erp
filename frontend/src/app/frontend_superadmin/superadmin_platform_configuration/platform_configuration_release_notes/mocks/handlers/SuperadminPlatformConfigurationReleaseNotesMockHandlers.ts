import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse, delay } from 'msw';

import { SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/config/superadmin_platform_configuration_release_notes.url_config';
import { SUPERADMIN_FEATURE_FLAGS, SUPERADMIN_RELEASE_NOTES } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/mocks/fixtures/SuperadminPlatformConfigurationReleaseNotesMockFixtures';
import { formatSuperadminPlatformConfigurationFeaturesCalendarDate } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/utils/SuperadminPlatformConfigurationReleaseNotesDateUtils';

import type { FeatureFlag, ReleaseNote } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/types/superadmin_platform_configuration_release_notes.types';
import type { ApiResponse } from '@/lib/api';

const BASE_URL = `*${SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE}`;
export const mockFlags: FeatureFlag[] = [...SUPERADMIN_FEATURE_FLAGS];
export let mockNotes: ReleaseNote[] = [...SUPERADMIN_RELEASE_NOTES];

export function resetSuperadminPlatformConfigurationFeaturesMockState(): void {
  mockNotes = [...SUPERADMIN_RELEASE_NOTES];
}

export const superadminFeaturesHandlers = [
  http.get(BASE_URL, async () => {
    await delay(250);
    return HttpResponse.json<ApiResponse<{ flags: FeatureFlag[]; notes: ReleaseNote[] }>>({
      success: true,
      message: 'Success',
      data: { flags: mockFlags, notes: mockNotes },
      requestId: crypto.randomUUID(),
    });
  }),
  http.post(BASE_URL, async ({ request }) => {
    await delay(250);
    let body: Partial<ReleaseNote>;
    try {
      body = (await request.json()) as Partial<ReleaseNote>;
    } catch {
      return HttpResponse.json<ApiResponse<ReleaseNote>>(
        {
          success: false,
          message: 'Invalid JSON payload.',
          error: 'Invalid JSON payload.',
          data: null,
          errorCode: 'VALIDATION_ERROR',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const newNote: ReleaseNote = {
      id: `rn${Date.now()}`,
      version: body.version || 'v1.0.0',
      title: body.title || 'New Note',
      content: body.content || '',
      date: body.date || formatSuperadminPlatformConfigurationFeaturesCalendarDate(new Date()),
      isPublished: body.isPublished || false,
    };
    mockNotes = [newNote, ...mockNotes];
    return HttpResponse.json<ApiResponse<ReleaseNote>>(
      {
        success: true,
        message: 'Created',
        data: newNote,
        requestId: crypto.randomUUID(),
      },
      { status: StatusCodes.CREATED },
    );
  }),
  http.patch(`${BASE_URL}/:id`, async ({ params, request }) => {
    await delay(250);
    const id = params.id as string;
    let body: Partial<ReleaseNote>;
    try {
      body = (await request.json()) as Partial<ReleaseNote>;
    } catch {
      return HttpResponse.json<ApiResponse<ReleaseNote>>(
        {
          success: false,
          message: 'Invalid JSON payload.',
          error: 'Invalid JSON payload.',
          data: null,
          errorCode: 'VALIDATION_ERROR',
          statusCode: StatusCodes.BAD_REQUEST,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    let updated: ReleaseNote | null = null;
    mockNotes = mockNotes.map((n) => {
      if (n.id === id) {
        updated = { ...n, ...body };
        return updated;
      }
      return n;
    });
    if (!updated) {
      return HttpResponse.json<ApiResponse<ReleaseNote>>(
        {
          success: false,
          message: 'Not found',
          error: 'Not found',
          data: null,
          errorCode: 'NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    return HttpResponse.json<ApiResponse<ReleaseNote>>({
      success: true,
      message: 'Updated',
      data: updated,
      requestId: crypto.randomUUID(),
    });
  }),
  http.delete(`${BASE_URL}/:id`, async ({ params }) => {
    await delay(200);
    const id = params.id as string;
    const exists = mockNotes.some((n) => n.id === id);
    if (!exists) {
      return HttpResponse.json<ApiResponse<null>>(
        {
          success: false,
          message: 'Not found',
          error: 'Not found',
          data: null,
          errorCode: 'NOT_FOUND',
          statusCode: StatusCodes.NOT_FOUND,
          requestId: crypto.randomUUID(),
        },
        { status: StatusCodes.NOT_FOUND },
      );
    }
    mockNotes = mockNotes.filter((n) => n.id !== id);
    return HttpResponse.json<ApiResponse<null>>({
      success: true,
      message: 'Deleted',
      data: null,
      requestId: crypto.randomUUID(),
    });
  }),
];

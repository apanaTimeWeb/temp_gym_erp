import { superadminFeaturesManagementApiFetch as apiFetch } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/api/superadmin_platform_configuration_release_notes_api_fetch.api';
import { SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/config/superadmin_platform_configuration_release_notes.url_config';
import { SuperadminPlatformConfigurationFeaturesDeleteDataSchema, SuperadminPlatformConfigurationFeaturesListDataSchema } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/schemas/superadmin_platform_configuration_release_notes_api.schemas';
import { ReleaseNoteSchema } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/schemas/superadmin_platform_configuration_release_notes_types.schemas';

import type { FeatureFlag, ReleaseNote } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_release_notes/types/superadmin_platform_configuration_release_notes.types';
import type { ApiResponse } from '@/lib/api';

/** Fetches release notes from the module-owned Superadmin release-notes endpoint. */
export async function fetchReleaseNotes(): Promise<ApiResponse<{ flags: FeatureFlag[]; notes: ReleaseNote[] }>> {
  return apiFetch<{ flags: FeatureFlag[]; notes: ReleaseNote[] }>(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE, {
    method: 'GET',
    dataSchema: SuperadminPlatformConfigurationFeaturesListDataSchema,
  });
}

/** Creates and publishes a release note using a caller-supplied UUIDv4 Idempotency-Key. */
export async function createReleaseNote(body: Partial<ReleaseNote>, idempotencyKey: string): Promise<ApiResponse<ReleaseNote>> {
  const submittedAt = new Date().toISOString();
  return apiFetch<ReleaseNote>(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.BASE, {
    method: 'POST',
    body: JSON.stringify({ ...body, date: body.date ?? submittedAt }),
    headers: { 'Idempotency-Key': idempotencyKey },
    dataSchema: ReleaseNoteSchema,
  });
}

/** Updates one release note by identifier with an Idempotency-Key header. */
export async function updateReleaseNote(id: string, body: Partial<ReleaseNote>, idempotencyKey: string): Promise<ApiResponse<ReleaseNote>> {
  return apiFetch<ReleaseNote>(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.NOTE(id), {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: { 'Idempotency-Key': idempotencyKey },
    dataSchema: ReleaseNoteSchema,
  });
}

/** Deletes one release note by identifier with an Idempotency-Key header. */
export async function deleteReleaseNote(id: string, idempotencyKey: string): Promise<ApiResponse<null>> {
  return apiFetch<null>(SUPERADMIN_PLATFORM_CONFIGURATION_RELEASE_NOTES_API.NOTE(id), {
    method: 'DELETE',
    headers: { 'Idempotency-Key': idempotencyKey },
    dataSchema: SuperadminPlatformConfigurationFeaturesDeleteDataSchema,
  });
}

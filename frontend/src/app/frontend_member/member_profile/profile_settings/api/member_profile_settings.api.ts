// RESPONSIBILITY: API client for Member Profile using canonical apiFetch<T> and Zod validation.
import { apiFetch } from '@/lib/api';

import { MEMBER_PROFILE_SETTINGS_API } from '@/app/frontend_member/member_profile/profile_settings/config/member_profile_settings.url_config';
import { memberProfileResponseSchema } from '@/app/frontend_member/member_profile/profile_settings/schemas/member_profile_settings.schemas';

import type { MemberProfileFormValues } from '@/app/frontend_member/member_profile/profile_settings/schemas/member_profile_settings.schemas';
import type { MemberProfileData } from '@/app/frontend_member/member_profile/profile_settings/types/member_profile_settings.types';
import type { ApiResponse } from '@/lib/api';

export async function fetchMemberProfile(): Promise<ApiResponse<MemberProfileData>> {
  return apiFetch<MemberProfileData>(MEMBER_PROFILE_SETTINGS_API.PROFILE, {
    method: 'GET',
    dataSchema: memberProfileResponseSchema,
  });
}

export async function updateMemberProfile(
  dto: MemberProfileFormValues,
  idempotencyKey: string,
): Promise<ApiResponse<MemberProfileData>> {
  return apiFetch<MemberProfileData>(MEMBER_PROFILE_SETTINGS_API.PROFILE, {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(dto),
    dataSchema: memberProfileResponseSchema,
  });
}

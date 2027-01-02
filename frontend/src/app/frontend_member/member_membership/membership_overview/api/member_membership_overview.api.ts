// RESPONSIBILITY: API client for Member Memberships using canonical apiFetch<T> and Zod validation.
import { apiFetch } from '@/lib/api';

import { MEMBER_MEMBERSHIP_OVERVIEW_API } from '@/app/frontend_member/member_membership/membership_overview/config/member_membership_overview.url_config';
import { memberMembershipListSchema } from '@/app/frontend_member/member_membership/membership_overview/schemas/member_membership_overview.schemas';

import type { MemberMembershipItem } from '@/app/frontend_member/member_membership/membership_overview/types/member_membership_overview.types';
import type { ApiResponse } from '@/lib/api';

export async function fetchMemberMemberships(): Promise<ApiResponse<MemberMembershipItem[]>> {
  return apiFetch<MemberMembershipItem[]>(MEMBER_MEMBERSHIP_OVERVIEW_API.LIST, {
    method: 'GET',
    dataSchema: memberMembershipListSchema,
  });
}

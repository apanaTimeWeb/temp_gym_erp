// RESPONSIBILITY: API client for Member Bookings & Plans using canonical apiFetch<T> and Zod validation.
import { apiFetch } from '@/lib/api';

import { MEMBER_BOOKINGS_OVERVIEW_API } from '@/app/frontend_member/member_bookings/bookings_overview/config/member_bookings_overview.url_config';
import { memberBookingsPayloadSchema } from '@/app/frontend_member/member_bookings/bookings_overview/schemas/member_bookings_overview.schemas';

import type { MemberBookingsPayload } from '@/app/frontend_member/member_bookings/bookings_overview/types/member_bookings_overview.types';
import type { ApiResponse } from '@/lib/api';

export async function fetchMemberBookings(): Promise<ApiResponse<MemberBookingsPayload>> {
  return apiFetch<MemberBookingsPayload>(MEMBER_BOOKINGS_OVERVIEW_API.LIST, {
    method: 'GET',
    dataSchema: memberBookingsPayloadSchema,
  });
}

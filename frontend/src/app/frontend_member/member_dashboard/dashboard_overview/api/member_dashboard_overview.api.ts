// RESPONSIBILITY: API client for Member Dashboard using canonical apiFetch<T> and Zod boundary validation.
// DATA FLOW: useMemberDashboardQueries -> member_dashboard_overview.api.ts -> @/lib/api apiFetch -> /api/v1/member/*.

import { apiFetch } from '@/lib/api';

import { MEMBER_DASHBOARD_OVERVIEW_API } from '@/app/frontend_member/member_dashboard/dashboard_overview/config/member_dashboard_overview.url_config';
import {
  memberDashboardDataSchema,
  memberQrCheckInDataSchema,
} from '@/app/frontend_member/member_dashboard/dashboard_overview/schemas/member_dashboard_overview.schemas';

import type {
  MemberDashboardData,
  MemberQrCheckInResult,
} from '@/app/frontend_member/member_dashboard/dashboard_overview/types/member_dashboard_overview.types';
import type { ApiResponse } from '@/lib/api';

export async function fetchMemberDashboard(): Promise<ApiResponse<MemberDashboardData>> {
  return apiFetch<MemberDashboardData>(MEMBER_DASHBOARD_OVERVIEW_API.DASHBOARD, {
    method: 'GET',
    dataSchema: memberDashboardDataSchema,
  });
}

export async function createMemberQrCheckIn(
  idempotencyKey: string,
): Promise<ApiResponse<MemberQrCheckInResult>> {
  return apiFetch<MemberQrCheckInResult>(MEMBER_DASHBOARD_OVERVIEW_API.QR_CHECKIN, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({}),
    dataSchema: memberQrCheckInDataSchema,
  });
}

// RESPONSIBILITY: API client for Member Attendance using canonical apiFetch<T> and Zod validation.
import { apiFetch } from '@/lib/api';

import { MEMBER_ATTENDANCE_HISTORY_API } from '@/app/frontend_member/member_attendance/attendance_history/config/member_attendance_history.url_config';
import {
  memberAttendanceCheckInSchema,
  memberAttendanceListSchema,
} from '@/app/frontend_member/member_attendance/attendance_history/schemas/member_attendance_history.schemas';

import type {
  MemberAttendanceCheckInResult,
  MemberAttendanceItem,
} from '@/app/frontend_member/member_attendance/attendance_history/types/member_attendance_history.types';
import type { ApiResponse } from '@/lib/api';

export async function fetchMemberAttendance(): Promise<ApiResponse<MemberAttendanceItem[]>> {
  return apiFetch<MemberAttendanceItem[]>(MEMBER_ATTENDANCE_HISTORY_API.LIST, {
    method: 'GET',
    dataSchema: memberAttendanceListSchema,
  });
}

export async function createMemberAttendanceCheckIn(
  idempotencyKey: string,
): Promise<ApiResponse<MemberAttendanceCheckInResult>> {
  return apiFetch<MemberAttendanceCheckInResult>(MEMBER_ATTENDANCE_HISTORY_API.QR_CHECKIN, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({}),
    dataSchema: memberAttendanceCheckInSchema,
  });
}

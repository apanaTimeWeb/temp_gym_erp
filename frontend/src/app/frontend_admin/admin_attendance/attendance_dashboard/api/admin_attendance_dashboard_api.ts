// RESPONSIBILITY: Owns typed HTTP access for Admin member and staff attendance queries and mutations.
// DATA FLOW: attendance UI state → typed params/DTOs → @/lib/api transport → Zod validation → TanStack Query.

import { z } from 'zod';
import { ADMIN_ATTENDANCE_DASHBOARD_API } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/config/admin_attendance_dashboard.url_config';
import {
  adminAttendanceRecordSchema,
  adminAttendanceSummarySchema,
  adminAttendanceTrendPointSchema,
  staffAttendanceListDataSchema,
  staffAttendanceRecordSchema,
  staffReferenceOptionSchema,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/schemas/AdminAttendanceDashboardSchemas';
import type { AdminAttendanceQueryParams } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardQueryTypes';
import type {
  AdminAttendanceRecord,
  AdminAttendanceSummary,
  AdminAttendanceTrendPoint,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceDashboardTypes';
import type {
  CreateStaffAttendanceDto,
  StaffAttendanceListData,
  StaffAttendanceQueryParams,
  StaffAttendanceRecord,
  StaffReferenceOption,
  UpdateStaffAttendanceDto,
} from '@/app/frontend_admin/admin_attendance/attendance_dashboard/types/AdminAttendanceStaffManagerTypes';
import { adminAttendanceDashboardApiFetch as apiFetch } from '@/app/frontend_admin/admin_attendance/attendance_dashboard/utils/AdminAttendanceDashboardApiResponse';

function buildQuery(params?: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  }
  return query.toString() ? `?${query.toString()}` : '';
}

async function fetchAttendanceRecords(params: AdminAttendanceQueryParams) {
  const { page, limit, branchId, search, status, dateRange, startDate, endDate } = params;
  return apiFetch<AdminAttendanceRecord[]>(
    `${ADMIN_ATTENDANCE_DASHBOARD_API.RECORDS}${buildQuery({ page, limit, branchId, search, status, dateRange, startDate, endDate })}`,
    { method: 'GET', dataSchema: z.array(adminAttendanceRecordSchema) },
  );
}

async function fetchAttendanceSummary(params: Pick<AdminAttendanceQueryParams, 'branchId' | 'dateRange' | 'startDate' | 'endDate'>) {
  const { branchId, dateRange, startDate, endDate } = params;
  return apiFetch<AdminAttendanceSummary>(
    `${ADMIN_ATTENDANCE_DASHBOARD_API.SUMMARY}${buildQuery({ branchId, dateRange, startDate, endDate })}`,
    { method: 'GET', dataSchema: adminAttendanceSummarySchema },
  );
}

async function fetchAttendanceTrend(params: Pick<AdminAttendanceQueryParams, 'branchId' | 'dateRange' | 'startDate' | 'endDate'>) {
  const { branchId, dateRange, startDate, endDate } = params;
  return apiFetch<AdminAttendanceTrendPoint[]>(
    `${ADMIN_ATTENDANCE_DASHBOARD_API.TREND}${buildQuery({ branchId, dateRange, startDate, endDate })}`,
    { method: 'GET', dataSchema: z.array(adminAttendanceTrendPointSchema) },
  );
}

async function fetchStaffAttendanceRecords(params: StaffAttendanceQueryParams) {
  const { page, limit, search, role, branchName, status } = params;
  return apiFetch<StaffAttendanceListData>(
    `${ADMIN_ATTENDANCE_DASHBOARD_API.STAFF_RECORDS}${buildQuery({ page, limit, search, role, branchName, status })}`,
    { method: 'GET', dataSchema: staffAttendanceListDataSchema },
  );
}

async function fetchStaffAttendanceOptions() {
  return apiFetch<StaffReferenceOption[]>(
    ADMIN_ATTENDANCE_DASHBOARD_API.STAFF_OPTIONS,
    { method: 'GET', dataSchema: z.array(staffReferenceOptionSchema) },
  );
}

async function createStaffAttendanceRecord(dto: CreateStaffAttendanceDto, idempotencyKey: string) {
  return apiFetch<StaffAttendanceRecord>(
    ADMIN_ATTENDANCE_DASHBOARD_API.STAFF_RECORDS,
    {
      method: 'POST',
      body: JSON.stringify(dto),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: staffAttendanceRecordSchema,
    },
  );
}

async function updateStaffAttendanceRecord(id: string, dto: UpdateStaffAttendanceDto, idempotencyKey: string) {
  return apiFetch<StaffAttendanceRecord>(
    ADMIN_ATTENDANCE_DASHBOARD_API.STAFF_RECORD_BY_ID(id),
    {
      method: 'PATCH',
      body: JSON.stringify(dto),
      headers: { 'Idempotency-Key': idempotencyKey },
      dataSchema: staffAttendanceRecordSchema,
    },
  );
}

export const AdminAttendanceApi = {
  fetchAttendanceRecords,
  fetchAttendanceSummary,
  fetchAttendanceTrend,
  fetchStaffAttendanceRecords,
  fetchStaffAttendanceOptions,
  createStaffAttendanceRecord,
  updateStaffAttendanceRecord,
} as const;

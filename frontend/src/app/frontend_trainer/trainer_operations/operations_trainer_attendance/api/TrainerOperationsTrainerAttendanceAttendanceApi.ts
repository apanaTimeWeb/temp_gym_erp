// RESPONSIBILITY: Owns Trainer Self-Attendance HTTP transport via @/lib/api with Zod envelope validation and typed errors.
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';

import {
  TRAINER_ATTENDANCE_DATE_FILTER_OPTIONS,
  TRAINER_ATTENDANCE_HISTORY_PAGE_SIZE,
} from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceConstants';
import {
  TrainerAttendanceMemberBasicSchema,
  TrainerAttendanceRecordSchema,
  TrainerAttendanceStatsSchema,
} from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/schemas/TrainerOperationsTrainerAttendanceAttendanceDomainSchemas';
import { TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/config/trainer_operations_trainer_attendance.url_config';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/schemas/TrainerOperationsTrainerAttendanceTrainerInfrastructureApiResponseSchema';
import type { TrainerAttendanceFetchParams } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceInteractionTypes';
import type { TrainerAttendanceListResult } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceListResult';
import type {
  TrainerAttendanceRecord,
  TrainerAttendanceStats,
  TrainerAttendanceMemberBasic,
  TrainerAttendanceCreateDto,
} from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceTypes';

export class TrainerOperationsTrainerAttendanceApiError extends Error {
  constructor(
    message: string,
    readonly errorCode: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'TrainerOperationsTrainerAttendanceApiError';
  }
}

function throwAttendanceApiFailure(response: unknown, fallbackCode: string): never {
  const failure = response as {
    message?: string;
    errorCode?: string;
    statusCode?: number;
  };
  throw new TrainerOperationsTrainerAttendanceApiError(
    failure.message ?? '',
    failure.errorCode ?? fallbackCode,
    failure.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR,
  );
}

/** Fetches paginated trainer/member attendance records. */
export async function fetchTrainerAttendanceRecords(params: TrainerAttendanceFetchParams): Promise<TrainerAttendanceListResult> {
  const queryParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) queryParams.set(key, String(value));
  });
  const q = queryParams.toString();
  const raw = await apiFetch<unknown>(`${TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.BASE}?${q}`);
  const response = TrainerInfrastructureApiResponseSchema(
    z.object({ attendance: z.array(TrainerAttendanceRecordSchema), total: z.number(), page: z.number(), limit: z.number() }),
  ).parse(raw);
  if (!response.success || !response.data) throwAttendanceApiFailure(response, 'TRAINER_ATTENDANCE_FETCH_FAILED');
  return { records: response.data.attendance, total: response.data.total, page: response.data.page, limit: response.data.limit };
}

/** Fetches all pages for an authoritative trainer-scoped history view. */
export async function fetchAllTrainerAttendanceRecords(
  params: Omit<TrainerAttendanceFetchParams, 'page' | 'limit'>,
): Promise<TrainerAttendanceRecord[]> {
  const pageSize = TRAINER_ATTENDANCE_HISTORY_PAGE_SIZE;
  const collected: TrainerAttendanceRecord[] = [];
  let expectedTotal: number | undefined;
  let page = 1;

  while (expectedTotal === undefined || collected.length < expectedTotal) {
    const pageResult = await fetchTrainerAttendanceRecords({ ...params, page, limit: pageSize, sortBy: 'date', sortDirection: 'asc' });
    if (!Number.isInteger(pageResult.total) || pageResult.total < 0) {
      throw new Error('The attendance history response contains an invalid total.');
    }
    if (pageResult.page !== page || pageResult.limit !== pageSize) {
      throw new Error('Attendance history returned unexpected pagination metadata. Refresh and retry.');
    }
    if (expectedTotal !== undefined && pageResult.total !== expectedTotal) {
      throw new Error('Attendance history changed while it was loading. Refresh and retry.');
    }
    expectedTotal = pageResult.total;
    if (pageResult.records.length > pageSize) {
      throw new Error('The attendance history response exceeded the requested page size.');
    }
    collected.push(...pageResult.records);
    if (expectedTotal === 0 || collected.length >= expectedTotal) break;
    if (pageResult.records.length === 0 || pageResult.records.length < pageSize) {
      throw new Error('The attendance history response ended before all records were loaded.');
    }
    page += 1;
  }

  const uniqueRecords = [...new Map(collected.map((record) => [record.id, record])).values()];
  if (expectedTotal === undefined || uniqueRecords.length !== expectedTotal || collected.length !== expectedTotal) {
    throw new Error('Attendance history was incomplete or changed while it was loading. Refresh and retry.');
  }
  return uniqueRecords;
}

const SUPPORTED_STATS_RANGES = new Set<string>(
  TRAINER_ATTENDANCE_DATE_FILTER_OPTIONS.map((option) => option.value),
);

export async function fetchTrainerAttendanceStats(range?: string): Promise<TrainerAttendanceStats> {
  const normalized = range ? range.trim().toUpperCase() : '';
  const url = normalized && SUPPORTED_STATS_RANGES.has(normalized)
    ? `${TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.STATS}?range=${encodeURIComponent(normalized)}`
    : TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.STATS;
  const raw = await apiFetch<unknown>(url);
  const response = TrainerInfrastructureApiResponseSchema(TrainerAttendanceStatsSchema).parse(raw);
  if (!response.success || !response.data) throwAttendanceApiFailure(response, 'TRAINER_ATTENDANCE_STATS_FAILED');
  return response.data;
}

export async function fetchTrainerAttendanceMembersBasic(): Promise<TrainerAttendanceMemberBasic[]> {
  const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.MEMBERS_BASIC);
  const response = TrainerInfrastructureApiResponseSchema(z.array(TrainerAttendanceMemberBasicSchema)).parse(raw);
  if (!response.success || !response.data) throwAttendanceApiFailure(response, 'TRAINER_ATTENDANCE_MEMBERS_FAILED');
  return response.data;
}

export async function createTrainerAttendanceRecord(dto: TrainerAttendanceCreateDto, idempotencyKey: string): Promise<{ data: TrainerAttendanceRecord; message: string }> {
  const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.BASE, {
    method: 'POST',
    body: JSON.stringify(dto),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(TrainerAttendanceRecordSchema).parse(raw);
  if (!response.success || !response.data) throwAttendanceApiFailure(response, 'TRAINER_ATTENDANCE_CREATE_FAILED');
  return { data: response.data, message: response.message };
}

export async function checkOutTrainerAttendance(staffId: string, checkOutTime: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.CHECKOUT(staffId), {
    method: 'POST',
    body: JSON.stringify({ checkOutTime }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(z.unknown()).parse(raw);
  if (!response.success) throwAttendanceApiFailure(response, 'TRAINER_ATTENDANCE_CHECKOUT_FAILED');
  return { message: response.message };
}

export async function selfCheckInTrainerAttendance(staffId: string, idempotencyKey: string): Promise<{ message: string }> {
  const raw = await apiFetch<unknown>(TRAINER_OPERATIONS_TRAINER_ATTENDANCE_API.BASE, {
    method: 'POST',
    body: JSON.stringify({ staffId, isSelfCheckIn: true }),
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerInfrastructureApiResponseSchema(z.unknown()).parse(raw);
  if (!response.success) throwAttendanceApiFailure(response, 'TRAINER_ATTENDANCE_SELF_CHECKIN_FAILED');
  return { message: response.message };
}

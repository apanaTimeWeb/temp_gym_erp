import { StatusCodes } from 'http-status-codes';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';

import { env } from '@/config/env';
import { TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/config/trainer_operations_member_attendance.url_config';
import { TrainerAttendanceMockHandlers, resetTrainerAttendanceMockData } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/mocks/handlers/TrainerOperationsMemberAttendanceAttendanceMockHandlers';

const server = setupServer(...TrainerAttendanceMockHandlers);
const base = env.NEXT_PUBLIC_API_URL;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterAll(() => server.close());
beforeEach(() => {
  resetTrainerAttendanceMockData();
  server.resetHandlers();
});

describe('TrainerAttendanceMockHandlers', () => {
  it('rejects a member create without member identity with 400 and leaves mutable state unchanged', async () => {
    const listUrl = `${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}?page=1&limit=10`;
    const before = await (await fetch(listUrl)).json() as { data: { attendance: unknown[]; total: number } };

    const response = await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'MEMBER', date: '2026-10-16', checkIn: '06:00' }),
    });
    expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    const body = (await response.json()) as { error: string; errorCode: string; validationErrors?: unknown[] };
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.errorCode).toBe('VALIDATION.DTO.FAILED');
    expect(body.validationErrors?.length).toBeGreaterThanOrEqual(1);

    const after = await (await fetch(listUrl)).json() as { data: { attendance: unknown[]; total: number } };
    expect(after.data.total).toBe(before.data.total);
    expect(after.data.attendance).toEqual(before.data.attendance);
  });

  it('accepts a valid member record with 201, replays with X-Cache: IDEMPOTENCY_HIT, and 409 on payload mismatch', async () => {
    const payload = { type: 'MEMBER', memberId: 'm1', date: '2026-10-16', checkIn: '06:30' };
    const response = await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'attendance-test-create' },
      body: JSON.stringify(payload),
    });
    expect(response.status).toBe(StatusCodes.CREATED);

    const replay = await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'attendance-test-create' },
      body: JSON.stringify(payload),
    });
    expect(replay.status).toBe(StatusCodes.CREATED);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflict = await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'attendance-test-create' },
      body: JSON.stringify({ ...payload, checkIn: '07:00' }),
    });
    expect(conflict.status).toBe(StatusCodes.CONFLICT);
    const conflictBody = (await conflict.json()) as { error: string; errorCode: string };
    expect(conflictBody.error).toBe('CONFLICT');
    expect(conflictBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');

    const list = await (await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}?page=1&limit=10`)).json() as { data: { attendance: Array<{ memberId?: string; checkIn?: string }> } };
    expect(list.data.attendance.some((record) => record.memberId === 'm1' && record.checkIn === '06:30')).toBe(true);
  });

  it('rejects self check-in without staff identity with 400 and does not create an unscoped record', async () => {
    const before = await (await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}?type=STAFF&page=1&limit=10`)).json() as { data: { total: number } };
    const response = await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'STAFF', date: '2026-10-16', isSelfCheckIn: true }),
    });
    expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    const after = await (await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}?type=STAFF&page=1&limit=10`)).json() as { data: { total: number } };
    expect(after.data.total).toBe(before.data.total);
  });

  it('keeps top-level and nested staff identity consistent for valid self check-in', async () => {
    const response = await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'attendance-self-check-in-test' },
      body: JSON.stringify({ type: 'STAFF', staffId: 'trainer-rbg1', date: '2026-10-16', isSelfCheckIn: true }),
    });
    expect(response.status).toBe(StatusCodes.CREATED);
    const list = await (await fetch(`${base}${TRAINER_OPERATIONS_MEMBER_ATTENDANCE_API.BASE}?type=STAFF&staffId=trainer-rbg1&page=1&limit=10`)).json() as { data: { attendance: Array<{ staffId?: string; staff?: { id: string } }> } };
    expect(list.data.attendance).toHaveLength(1);
    expect(list.data.attendance[0]).toMatchObject({ staffId: 'trainer-rbg1', staff: { id: 'trainer-rbg1' } });
  });
});

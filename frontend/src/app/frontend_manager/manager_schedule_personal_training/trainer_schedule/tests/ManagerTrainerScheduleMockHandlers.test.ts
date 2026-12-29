// RESPONSIBILITY: Regression tests for trainer_schedule MSW parity, API param hygiene, Zod shift invariants & idempotency replay.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_TRAINER_SCHEDULE_API } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/config/manager_trainer_schedule.url_config';
import {
  managerScheduleHandlers,
  resetManagerTrainerScheduleMockState,
} from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/mocks/handlers/ManagerTrainerScheduleMockHandlers';
import { managerScheduleShiftFormSchema } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/schemas/manager_trainer_schedule_shift_form.schemas';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerScheduleHandlers);
  resetManagerTrainerScheduleMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerTrainerSchedule MSW & schema contract', () => {
  it('enforces 24h HH:MM time format and blocks self-substitution in form schema', () => {
    expect(
      managerScheduleShiftFormSchema.safeParse({
        trainerId: 't1',
        day: 'Monday',
        startTime: '25:00',
        endTime: '26:00',
        status: 'Active',
      }).success,
    ).toBe(false);

    expect(
      managerScheduleShiftFormSchema.safeParse({
        trainerId: 't1',
        day: 'Monday',
        startTime: '06:00',
        endTime: '10:00',
        status: 'Leave',
        substituteTrainerId: 't1',
      }).success,
    ).toBe(false);
  });

  it('returns 201 Created, replays with X-Cache header, and rejects overlapping/malformed/self-sub requests', async () => {
    const url = ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.SHIFTS);
    const key = '11111111-1111-4111-8111-111111111111';
    const payload = { trainerId: 't2', day: 'Thursday', startTime: '09:00', endTime: '13:00', status: 'Active' };

    const created = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(created.status).toBe(201);

    const replay = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
      body: JSON.stringify(payload),
    });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const overlap = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '22222222-2222-4222-8222-222222222222' },
      body: JSON.stringify({ trainerId: 't2', day: 'Thursday', startTime: '10:00', endTime: '14:00', status: 'Active' }),
    });
    expect(overlap.status).toBe(409);

    const selfSub = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '33333333-3333-4333-8333-333333333333' },
      body: JSON.stringify({ trainerId: 't2', day: 'Sunday', startTime: '09:00', endTime: '12:00', status: 'Leave', substituteTrainerId: 't2' }),
    });
    expect(selfSub.status).toBe(400);

    const malformed = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '44444444-4444-4444-8444-444444444444' },
      body: '{bad-json',
    });
    expect(malformed.status).toBe(400);
  });

  it('treats day=All as unfiltered and clones returned state safely', async () => {
    const res = await fetch(`${ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.BASE)}?day=All`);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: { trainers: Array<{ trainerName: string; shifts: unknown[] }> } };
    expect(json.data.trainers.length).toBeGreaterThanOrEqual(3);
    json.data.trainers[0]!.trainerName = 'MUTATED';

    const res2 = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_TRAINER_SCHEDULE_API.BASE));
    const json2 = (await res2.json()) as { data: { trainers: Array<{ trainerName: string }> } };
    expect(json2.data.trainers[0]!.trainerName).not.toBe('MUTATED');
  });
});

// RESPONSIBILITY: Regression tests for workout_plan_management MSW handlers (201, idempotency replay, 400/404/409, empty totalPages=0, structuredClone).
import { StatusCodes } from 'http-status-codes';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/config/manager_workout_diet_library_workout_plan_management.url_config';
import {
  managerWorkoutHandlers,
  resetManagerWorkoutPlanManagementMockState,
} from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/mocks/handlers/ManagerWorkoutPlanManagementMockHandlers';

const server = setupServer(...managerWorkoutHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetManagerWorkoutPlanManagementMockState();
});
afterAll(() => server.close());

describe('ManagerWorkoutPlanManagementMockHandlers regression contract', () => {
  it('filters by duration/level case-insensitively and returns totalPages=0 when empty', async () => {
    const res = await fetch(
      `${ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE)}?search=30%20min&level=beginner`,
    );
    expect(res.status).toBe(StatusCodes.OK);
    const json = await res.json();
    expect(json.data.total).toBe(1);
    expect(json.data.workouts[0].id).toBe('wk-104');
    expect(json.data.workouts[0].level).toBe('BEGINNER');

    const emptyRes = await fetch(
      `${ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE)}?search=no-such-plan`,
    );
    const emptyJson = await emptyRes.json();
    expect(emptyJson.data.total).toBe(0);
    expect(emptyJson.meta.totalPages).toBe(0);
    expect(emptyJson.meta.hasNextPage).toBe(false);
  });

  it('validates POST payload (400), rejects duplicates (409), returns 201 and replays Idempotency-Key', async () => {
    const url = ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE);

    const badJson = await fetch(url, { method: 'POST', body: '{bad' });
    expect(badJson.status).toBe(StatusCodes.BAD_REQUEST);

    const badLevel = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Plan', level: 'ALL', days: 3, exercises: 6, focus: 'Strength', duration: '45 min' }),
    });
    expect(badLevel.status).toBe(StatusCodes.BAD_REQUEST);

    const dup = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'beginner full body', level: 'BEGINNER', days: 3, exercises: 6, focus: 'Strength', duration: '45 min' }),
    });
    expect(dup.status).toBe(StatusCodes.CONFLICT);

    const key = '11111111-1111-4111-8111-111111111111';
    const payload = JSON.stringify({ name: 'Push Pull Legs', level: 'INTERMEDIATE', days: 6, exercises: 18, focus: 'Hypertrophy', duration: '75 min', tags: ['PPL'] });
    const first = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: payload });
    expect(first.status).toBe(StatusCodes.CREATED);
    const firstJson = await first.json();
    expect(firstJson.data.name).toBe('Push Pull Legs');

    const replay = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: payload });
    expect(replay.status).toBe(StatusCodes.CREATED);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    const replayJson = await replay.json();
    expect(replayJson.data.id).toBe(firstJson.data.id);
  });

  it('guards PATCH/DELETE with 404, 409 duplicate rename, idempotency replay, and structuredClone isolation', async () => {
    const missingPatch = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUT('wk-missing')), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Missing' }),
    });
    expect(missingPatch.status).toBe(StatusCodes.NOT_FOUND);

    const dupRename = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUT('wk-101')), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'advanced hypertrophy' }),
    });
    expect(dupRename.status).toBe(StatusCodes.CONFLICT);

    const list1 = await (await fetch(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE))).json();
    list1.data.workouts[0].name = 'MUTATED';
    const list2 = await (await fetch(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUTS_BASE))).json();
    expect(list2.data.workouts[0].name).not.toBe('MUTATED');

    const delKey = '22222222-2222-4222-8222-222222222222';
    const delUrl = ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.WORKOUT('wk-101'));
    const del1 = await fetch(delUrl, { method: 'DELETE', headers: { 'Idempotency-Key': delKey } });
    expect(del1.status).toBe(StatusCodes.OK);
    const del2 = await fetch(delUrl, { method: 'DELETE', headers: { 'Idempotency-Key': delKey } });
    expect(del2.status).toBe(StatusCodes.OK);
    expect(del2.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const delMissing = await fetch(delUrl, { method: 'DELETE' });
    expect(delMissing.status).toBe(StatusCodes.NOT_FOUND);
  });
});

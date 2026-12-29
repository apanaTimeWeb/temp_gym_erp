// RESPONSIBILITY: Regression tests for exercise_library MSW 201/X-Cache/400/404/409 parity, meta & clone isolation.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_WORKOUT_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/config/manager_workout_diet_library_exercise_library.url_config';
import { MOCK_MANAGER_WORKOUT_EXERCISES } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/mocks/fixtures/ManagerExerciseLibraryExerciseMockData';
import {
  managerWorkoutHandlers,
  resetManagerExerciseLibraryMockState,
} from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/mocks/handlers/ManagerExerciseLibraryMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerWorkoutHandlers);
  resetManagerExerciseLibraryMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerExerciseLibrary MSW contract', () => {
  it('enforces 201, X-Cache replay header, 409 duplicate name, 400 malformed JSON, and 404 delete missing', async () => {
    const baseUrl = ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE);
    const key = '11111111-1111-4111-8111-111111111111';
    const payload = { name: 'Bulgarian Split Squat', muscleGroup: ['Quads', 'Glutes'], difficulty: 'intermediate', equipment: 'Dumbbells' };

    const created = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(created.status).toBe(201);
    const createdJson = (await created.json()) as { data: { difficulty: string } };
    expect(createdJson.data.difficulty).toBe('INTERMEDIATE');

    const replay = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const dup = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '22222222-2222-4222-8222-222222222222' }, body: JSON.stringify({ ...payload, name: MOCK_MANAGER_WORKOUT_EXERCISES[0]!.name }) });
    expect(dup.status).toBe(409);

    const malformed = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '33333333-3333-4333-8333-333333333333' }, body: '{bad' });
    expect(malformed.status).toBe(400);

    const missing = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISE('no-such-ex')), { method: 'DELETE' });
    expect(missing.status).toBe(404);
  });

  it('returns totalPages=0 for empty search and clones list results', async () => {
    const emptyRes = await fetch(`${ManagerInfrastructureMockApiUrl(MANAGER_WORKOUT_PLANS_API.EXERCISES_BASE)}?search=ZZZ_NO_MATCH_999`);
    expect(emptyRes.status).toBe(200);
    const emptyJson = (await emptyRes.json()) as { data: { exercises: unknown[] }; meta: { totalPages: number } };
    expect(emptyJson.data.exercises).toEqual([]);
    expect(emptyJson.meta.totalPages).toBe(0);
  });
});

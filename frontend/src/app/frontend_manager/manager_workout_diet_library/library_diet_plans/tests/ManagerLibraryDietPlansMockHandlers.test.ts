// RESPONSIBILITY: Regression tests for library_diet_plans MSW 201/X-Cache/400/404/409 parity, meta & schema flags.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_LIBRARY_DIET_PLANS_API } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/config/manager_library_diet_plans.url_config';
import { MOCK_MANAGER_DIET_PLANS } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/mocks/fixtures/ManagerLibraryDietPlansDietMockData';
import {
  managerLibraryHandlers,
  resetManagerLibraryDietPlansMockState,
} from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/mocks/handlers/ManagerLibraryDietPlansMockHandlers';
import { dietPlanSchema } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/schemas/manager_library_diet_plans.schemas';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerLibraryHandlers);
  resetManagerLibraryDietPlansMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerLibraryDietPlans MSW & schema contract', () => {
  it('returns 201 Created, X-Cache replay header, 409 duplicate title, 400 malformed JSON, and 404 delete missing', async () => {
    const baseUrl = ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE);
    const key = '11111111-1111-4111-8111-111111111111';
    const payload = { name: 'Lean Bulk 2800', goal: 'Muscle Gain', meals: ['Oats'] };

    const created = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(created.status).toBe(201);

    const replay = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const dup = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '22222222-2222-4222-8222-222222222222' }, body: JSON.stringify({ ...payload, name: MOCK_MANAGER_DIET_PLANS[0]!.name }) });
    expect(dup.status).toBe(409);

    const malformed = await fetch(baseUrl, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': '33333333-3333-4333-8333-333333333333' }, body: '{bad' });
    expect(malformed.status).toBe(400);

    const missing = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLAN_DELETE('missing-dp')), { method: 'DELETE' });
    expect(missing.status).toBe(404);
  });

  it('returns totalPages=0 for empty diet plan search and preserves deletionRequested/createdBy in Zod schema', async () => {
    const emptyRes = await fetch(`${ManagerInfrastructureMockApiUrl(MANAGER_LIBRARY_DIET_PLANS_API.DIET_PLANS_BASE)}?search=ZZZ_NO_MATCH_999`);
    expect(emptyRes.status).toBe(200);
    const json = (await emptyRes.json()) as { data: { dietPlans: unknown[] }; meta: { totalPages: number } };
    expect(json.data.dietPlans).toEqual([]);
    expect(json.meta.totalPages).toBe(0);

    const parsed = dietPlanSchema.safeParse({
      id: 'dp-1', name: 'Cut', goal: 'Weight Loss', meals: [], isActive: true,
      deletionRequested: true, deletionReason: 'Outdated', createdBy: 'Coach A',
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.deletionRequested).toBe(true);
      expect(parsed.data.createdBy).toBe('Coach A');
    }
  });
});

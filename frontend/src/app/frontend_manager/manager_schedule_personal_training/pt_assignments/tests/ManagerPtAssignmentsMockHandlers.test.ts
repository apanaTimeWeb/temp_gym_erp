// RESPONSIBILITY: Regression tests for PT MSW 201/IDEMPOTENCY_HIT/409/400, session decrement, structuredClone & PaginationMeta.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerPtAssignmentsApi } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.api';
import { MANAGER_PT_ASSIGNMENTS_API } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/config/manager_pt_assignments.url_config';
import { managerPtHandlers, resetManagerPtAssignmentsMockState } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/mocks/handlers/ManagerPtAssignmentsMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerPtHandlers);
  resetManagerPtAssignmentsMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerPtAssignmentsMockHandlers regressions', () => {
  it('returns 201 Created, resolves package pricing/endDate, replays with X-Cache: IDEMPOTENCY_HIT, and returns 409 on conflict', async () => {
    const key = crypto.randomUUID();
    const url = ManagerInfrastructureMockApiUrl(MANAGER_PT_ASSIGNMENTS_API.ASSIGNMENTS);
    const body = { memberId: 'mem-1', trainerId: 'tr-1', packageId: 'pkg-1', startDate: '2026-12-01' };

    const first = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) });
    expect(first.status).toBe(201);
    const firstData = (await first.json()) as { data: { totalAmount: number; endDate: string; sessionsRemaining: number; totalSessions: number } };
    expect(firstData.data.totalAmount).toBe(1200000);
    expect(firstData.data.totalSessions).toBe(12);
    expect(firstData.data.sessionsRemaining).toBe(12);
    expect(firstData.data.endDate).toBe('2026-12-31');

    const replay = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mismatch = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ ...body, packageId: 'pkg-2' }) });
    expect(mismatch.status).toBe(409);

    const badJson = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: '{bad' });
    expect(badJson.status).toBe(400);
  });

  it('decrements sessionsRemaining on complete-session, rejects 0 remaining with 409, and returns PaginationMeta', async () => {
    const empty = await ManagerPtAssignmentsApi.fetchAssignments({ search: 'ZZZ-NONE', page: '1', limit: '10' });
    expect(empty.success).toBe(true);
    if (empty.success) expect(empty.meta?.totalPages).toBe(0);

    const done1 = await ManagerPtAssignmentsApi.markSessionComplete('asg-3', crypto.randomUUID());
    expect(done1.success).toBe(true);
    if (done1.success) {
      expect(done1.data.completedSessions).toBe(36);
      expect(done1.data.sessionsRemaining).toBe(0);
    }

    const done2 = await ManagerPtAssignmentsApi.markSessionComplete('asg-3', crypto.randomUUID());
    expect(done2.success).toBe(false);
    if (!done2.success) expect(done2.statusCode).toBe(409);
  });
});

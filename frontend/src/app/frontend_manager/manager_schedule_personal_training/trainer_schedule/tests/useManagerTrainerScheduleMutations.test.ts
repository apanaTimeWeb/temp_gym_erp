import { act, renderHook } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerTrainerScheduleQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/api/manager_trainer_schedule.query_keys';
import { useManagerTrainerScheduleMutations } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/hooks/useManagerTrainerScheduleMutations';
import { managerScheduleHandlers, resetManagerTrainerScheduleMockState } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/mocks/handlers/ManagerTrainerScheduleMockHandlers';
import { ManagerTrainerScheduleDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/trainer_schedule/utils/ManagerTrainerScheduleDomainError';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null },
  }),
}));

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerScheduleHandlers);
  resetManagerTrainerScheduleMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('useManagerTrainerScheduleMutations contract', () => {
  it('exports the dedicated mutation hook', () => {
    expect(typeof useManagerTrainerScheduleMutations).toBe('function');
  });

  it('isolates schedule query keys across tenant, branch, and user scopes', () => {
    const keyA = ManagerTrainerScheduleQueryKeys.list({ day: 'Monday' }, { tenantId: 'gym-1', userId: 'mgr-1' });
    const keyB = ManagerTrainerScheduleQueryKeys.list({ day: 'Monday' }, { tenantId: 'gym-2', userId: 'mgr-1' });
    expect(keyA).not.toEqual(keyB);
    expect(keyA.slice(0, 4)).toEqual(ManagerTrainerScheduleQueryKeys.scopedAll({ tenantId: 'gym-1', userId: 'mgr-1' }));
    expect(keyA[2]).toBe('all');
  });

  it('throws ManagerTrainerScheduleDomainError when shift creation fails for an unknown trainer', async () => {
    const { result } = renderHook(() => useManagerTrainerScheduleMutations(), { wrapper: ManagerMocksTestProviders });
    let caughtError: unknown;
    await act(async () => {
      try {
        await result.current.create.mutateAsync({
          body: {
            trainerId: 'missing-trainer',
            day: 'Monday',
            startTime: '09:00',
            endTime: '17:00',
            status: 'Active',
          },
          idempotencyKey: '00000000-0000-4000-8000-000000000001',
        });
      } catch (err) {
        caughtError = err;
      }
    });
    expect(caughtError).toBeInstanceOf(ManagerTrainerScheduleDomainError);
    expect((caughtError as Error).message).toBe('Trainer not found in this branch.');
  });
});

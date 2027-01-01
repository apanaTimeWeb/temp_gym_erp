import { act, renderHook } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerPtAssignmentsQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.query_keys';
import { useManagerPtAssignmentsMutations } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/hooks/useManagerPtAssignmentsMutations';
import { managerPtHandlers, resetManagerPtAssignmentsMockState } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/mocks/handlers/ManagerPtAssignmentsMockHandlers';
import { ManagerPtAssignmentsDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsDomainError';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', branchId: null },
  }),
}));

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerPtHandlers);
  resetManagerPtAssignmentsMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('useManagerPtAssignmentsMutations contract', () => {
  it('exports the dedicated mutation hook', () => {
    expect(typeof useManagerPtAssignmentsMutations).toBe('function');
  });

  it('isolates PT query keys across tenant, branch, and user scopes', () => {
    const keyA = ManagerPtAssignmentsQueryKeys.assignments({ page: '1' }, { tenantId: 'gym-1', userId: 'mgr-1' });
    const keyB = ManagerPtAssignmentsQueryKeys.assignments({ page: '1' }, { tenantId: 'gym-2', userId: 'mgr-1' });
    expect(keyA).not.toEqual(keyB);
    expect(keyA.slice(0, 4)).toEqual(ManagerPtAssignmentsQueryKeys.scopedAll({ tenantId: 'gym-1', userId: 'mgr-1' }));
    expect(keyA[2]).toBe('all');
  });

  it('throws ManagerPtAssignmentsDomainError when marking a session on an unknown assignment', async () => {
    const { result } = renderHook(() => useManagerPtAssignmentsMutations(), { wrapper: ManagerMocksTestProviders });
    let caughtError: unknown;
    await act(async () => {
      try {
        await result.current.handleMarkSession('unknown-assignment-id');
      } catch (err) {
        caughtError = err;
      }
    });
    expect(caughtError).toBeInstanceOf(ManagerPtAssignmentsDomainError);
    expect((caughtError as Error).message).toBe('Not found');
  });
});

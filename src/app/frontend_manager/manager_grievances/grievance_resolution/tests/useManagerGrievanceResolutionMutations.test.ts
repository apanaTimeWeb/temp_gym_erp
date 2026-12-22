import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerGrievanceResolutionApi } from '@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api';
import { useManagerGrievanceResolutionMutations } from '@/app/frontend_manager/manager_grievances/grievance_resolution/hooks/useManagerGrievanceResolutionMutations';

const invalidateQueries = vi.fn();
const mutations: Array<{ mutationFn: (args: never) => Promise<unknown>; onSuccess?: (res: unknown, vars: unknown) => Promise<void> }> = [];
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'user-1', tenantId: 'tenant-1' } })),
}));
vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn((config: { mutationFn: (args: never) => Promise<unknown>; onSuccess?: (res: unknown, vars: unknown) => Promise<void> }) => {
    mutations.push(config);
    return { mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: { id: 'g1' } }), isPending: false };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries })),
}));
vi.mock('@/app/frontend_manager/manager_grievances/grievance_resolution/utils/ManagerGrievanceResolutionErrorToast', () => ({
  showManagerGrievanceResolutionSuccessToast: vi.fn(),
  showManagerGrievanceResolutionErrorToast: vi.fn(),
}));
vi.mock('@/app/frontend_manager/manager_grievances/grievance_resolution/api/manager_grievance_resolution.api', () => ({
  ManagerGrievanceResolutionApi: { createGrievanceTicket: vi.fn(), resolveGrievanceTicket: vi.fn() },
}));

describe('useManagerGrievanceResolutionMutations', () => {
  it('registers create/resolve mutations, throws domain errors, and invalidates scoped cache', async () => {
    mutations.length = 0;
    invalidateQueries.mockReset();
    const { result } = renderHook(() => useManagerGrievanceResolutionMutations());
    expect(result.current.createGrievanceTicket).toBeDefined();
    expect(result.current.resolveGrievanceTicket).toBeDefined();
    expect(mutations).toHaveLength(2);

    vi.mocked(ManagerGrievanceResolutionApi.createGrievanceTicket).mockResolvedValueOnce({
      success: false,
      requestId: 'req-2',
      statusCode: 400,
      errorCode: 'VALIDATION_ERROR',
      message: 'Create failed',
      data: null,
    });
    await expect(
      mutations[0]!.mutationFn({ payload: { memberName: 'A', category: 'OTHER', issue: 'B' }, idempotencyKey: 'k1' } as never),
    ).rejects.toThrow('Create failed');

    await mutations[0]!.onSuccess?.({ success: true, message: 'Created', data: { id: 'g1' } }, {});
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['manager_grievance', 'scoped', 'tenant-1', 'all', 'user-1'],
    });
  });
});

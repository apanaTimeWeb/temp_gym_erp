import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import { useManagerMaintenanceRequestsMutations } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsMutations';

interface MockMutationConfig {
  mutationFn: (vars: unknown) => Promise<unknown>;
  onSuccess?: (res: unknown, vars: unknown) => Promise<void> | void;
}

const mutations: MockMutationConfig[] = [];
vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn((config: MockMutationConfig) => {
    mutations.push(config);
    return { mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: { id: 'm1' } }), isPending: false };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn().mockResolvedValue(undefined) })),
}));
vi.mock('@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast', () => ({
  ManagerInfrastructureShowSuccessToast: vi.fn(),
}));
vi.mock('@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast', () => ({
  ManagerInfrastructureShowErrorToast: vi.fn(),
}));
vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api', () => ({
  ManagerMaintenanceRequestsApi: { createMaintenanceTicket: vi.fn(), resolveMaintenanceTicket: vi.fn() },
}));

describe('useManagerMaintenanceRequestsMutations', () => {
  it('registers create and resolve mutations, throws on !success, and passes ticket id to toast', async () => {
    mutations.length = 0;
    const { result } = renderHook(() => useManagerMaintenanceRequestsMutations());
    expect(result.current.createMaintenanceTicket).toBeDefined();
    expect(result.current.resolveMaintenanceTicket).toBeDefined();
    expect(mutations).toHaveLength(2);

    vi.mocked(ManagerMaintenanceRequestsApi.createMaintenanceTicket).mockResolvedValueOnce({
      success: false,
      statusCode: 500,
      errorCode: 'CREATE_FAILED',
      message: 'Backend create error',
      data: null,
      requestId: 'req-2',
    });

    await expect(
      mutations[0]!.mutationFn({ payload: { title: 'x', equipment: 'y', priority: 'HIGH' }, idempotencyKey: 'k-1' }),
    ).rejects.toBeInstanceOf(ManagerInfrastructureDomainError);

    await mutations[1]!.onSuccess?.({ success: true, message: 'Resolved', data: { id: 'mt-42' }, requestId: 'req-3' }, { id: 'mt-42', idempotencyKey: 'k-2' });
    expect(ManagerInfrastructureShowSuccessToast).toHaveBeenCalledWith('Resolved', 'manager-maintenance-resolve-mt-42');
  });
});

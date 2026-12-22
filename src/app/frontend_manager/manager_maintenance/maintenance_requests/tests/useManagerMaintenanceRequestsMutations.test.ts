import { renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { ManagerMaintenanceRequestsApi } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api';
import {
  ManagerMaintenanceRequestsValidationError,
  useManagerMaintenanceRequestsMutations,
} from '@/app/frontend_manager/manager_maintenance/maintenance_requests/hooks/useManagerMaintenanceRequestsMutations';
import { showManagerMaintenanceRequestsSuccessToast } from '@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsErrorToast';

interface MockMutationConfig {
  mutationFn: (vars: unknown) => Promise<unknown>;
  onSuccess?: (res: unknown, vars: unknown) => Promise<void> | void;
}

const mutations: MockMutationConfig[] = [];
const invalidateQueries = vi.fn().mockResolvedValue(undefined);
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(() => ({ can: () => false, user: { id: 'mgr-1', tenantId: 'gym-1' } })),
}));
vi.mock('@tanstack/react-query', () => ({
  useMutation: vi.fn((config: MockMutationConfig) => {
    mutations.push(config);
    return { mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: { id: 'm1' } }), isPending: false };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries })),
}));
vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/utils/ManagerMaintenanceRequestsErrorToast', () => ({
  showManagerMaintenanceRequestsSuccessToast: vi.fn(),
  showManagerMaintenanceRequestsErrorToast: vi.fn(),
}));
vi.mock('@/app/frontend_manager/manager_maintenance/maintenance_requests/api/manager_maintenance_requests.api', () => ({
  ManagerMaintenanceRequestsApi: { createMaintenanceTicket: vi.fn(), resolveMaintenanceTicket: vi.fn() },
}));

describe('useManagerMaintenanceRequestsMutations', () => {
  it('throws validation domain error on !success, invalidates scoped prefix, and passes deterministic toast id', async () => {
    mutations.length = 0;
    invalidateQueries.mockClear();
    const { result } = renderHook(() => useManagerMaintenanceRequestsMutations());
    expect(result.current.createMaintenanceTicket).toBeDefined();
    expect(result.current.resolveMaintenanceTicket).toBeDefined();
    expect(mutations).toHaveLength(2);

    vi.mocked(ManagerMaintenanceRequestsApi.createMaintenanceTicket).mockResolvedValueOnce({
      success: false,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'CREATE_FAILED',
      message: 'Backend create error',
      data: null,
      requestId: 'req-2',
    });

    await expect(
      mutations[0]!.mutationFn({ payload: { title: 'x', equipment: 'y', priority: 'HIGH' }, idempotencyKey: 'k-1' }),
    ).rejects.toBeInstanceOf(ManagerMaintenanceRequestsValidationError);

    await mutations[1]!.onSuccess?.(
      { success: true, message: 'Resolved', data: { id: 'mt-42' }, requestId: 'req-3' },
      { id: 'mt-42', idempotencyKey: 'k-2' },
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['manager_maintenance', 'gym-1', 'all', 'mgr-1'],
    });
    expect(showManagerMaintenanceRequestsSuccessToast).toHaveBeenCalledWith('Resolved', 'manager-maintenance-resolve-mt-42');
  });
});
